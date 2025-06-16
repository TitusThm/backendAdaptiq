import express from "express";
import Stripe from "stripe";
import dotenv from "dotenv";
import User from "../models/User.js";
import Subscription from "../models/Subscription.js";
import StripePaymentDetails from "../models/StripePaymentDetails.js";

dotenv.config();

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post(
    '/',
    express.raw({type: 'application/json'}),
    async (req, res) => {
        console.log('Webhook received!');
        const sig = req.headers['stripe-signature'];
        const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

        let event;

        try {
            event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
            console.log('Webhook signature verified');
        } catch (err) {
            console.error('Webhook signature verification failed:', err.message);
            return res.status(400).send(`Webhook Error: ${err.message}`);
        }

        // Log the event type
        console.log('Event Type:', event.type);

        switch (event.type) {
            case 'checkout.session.completed':
                const session = event.data.object;
                
                // Enhanced logging
                console.log('Raw webhook event data:');
                console.log(JSON.stringify(event, null, 2));
                
                console.log('Checkout Session Completed:');
                console.log('- Session ID:', session.id);
                console.log('- Customer Email:', session.customer_email);
                console.log('- Customer:', session.customer);
                console.log('- Subscription:', session.subscription);
                console.log('- Payment Status:', session.payment_status);
                console.log('- Raw Metadata:', JSON.stringify(session.metadata));
                
                if (session.metadata?.userId) {
                    console.log('User ID from metadata:', session.metadata.userId);
                    
                    try {
                        // Find the user
                        const user = await User.findById(session.metadata.userId);
                        if (!user) {
                            console.error('User not found:', session.metadata.userId);
                            break;
                        }

                        // Update or create Stripe payment details
                        let stripeDetails = await StripePaymentDetails.findOneAndUpdate(
                            { user: user._id },
                            {
                                stripeCustomerId: session.customer,
                                stripePaymentMethodId: session.subscription, // Using subscription ID as payment method ID
                                user: user._id
                            },
                            { upsert: true, new: true }
                        );

                        // Update or create subscription
                        let subscription = await Subscription.findOneAndUpdate(
                            { user: user._id },
                            {
                                type: 'PREMIUM',
                                startDate: new Date(),
                                user: user._id
                            },
                            { upsert: true, new: true }
                        );

                        // Update user with subscription and stripe details
                        user.subscription = subscription._id;
                        user.stripePaymentDetails = stripeDetails._id;
                        await user.save();

                        console.log('Successfully updated user subscription to premium:', user._id);
                    } catch (error) {
                        console.error('Error updating subscription:', error);
                    }
                } else {
                    console.warn('No user ID found in metadata!');
                    console.log('Full session object:', JSON.stringify(session, null, 2));
                }
                break;

            case 'customer.subscription.deleted':
                const deletedSubscription = event.data.object;
                console.log('Subscription Deleted:');
                console.log('- Subscription ID:', deletedSubscription.id);
                console.log('- Customer:', deletedSubscription.customer);
                
                try {
                    // Find the user by Stripe customer ID
                    const stripeDetails = await StripePaymentDetails.findOne({
                        stripeCustomerId: deletedSubscription.customer
                    }).populate('user');

                    if (!stripeDetails || !stripeDetails.user) {
                        console.error('No user found for customer:', deletedSubscription.customer);
                        break;
                    }

                    // Update subscription to FREE
                    await Subscription.findOneAndUpdate(
                        { user: stripeDetails.user._id },
                        {
                            type: 'FREE',
                            startDate: new Date()
                        }
                    );

                    console.log('Successfully downgraded user subscription to free:', stripeDetails.user._id);
                } catch (error) {
                    console.error('Error handling subscription deletion:', error);
                }
                break;

            default:
                console.log(`Unhandled event type: ${event.type}`);  
        }

        // Send response
        console.log('Webhook processed successfully');
        res.status(200).json({received: true});
    }
);

export default router;