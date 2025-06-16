import express from "express";
import Stripe from "stripe";
import dotenv from "dotenv";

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
                
                // Log all session data
                console.log('Checkout Session Completed:');
                console.log('- Session ID:', session.id);
                console.log('- Customer Email:', session.customer_email);
                console.log('- Customer:', session.customer);
                console.log('- Subscription:', session.subscription);
                console.log('- Payment Status:', session.payment_status);
                console.log('Full session data:', JSON.stringify(session, null, 2));
                console.log('- Metadata:', session.metadata);
                
                if (session.metadata?.userId) {
                    console.log('User ID from metadata:', session.metadata.userId);
                } else {
                    console.warn('No user ID found in metadata!');
                    console.log('Full event data:', JSON.stringify(event, null, 2));
                }
                
                //TODO: Log that user has subscription to database
                break;

            case 'customer.subscription.deleted':
                const deletedSubscription = event.data.object;
                console.log('Subscription Deleted:');
                console.log('- Subscription ID:', deletedSubscription.id);
                console.log('- Customer:', deletedSubscription.customer);
                //TODO: Abo beenden in DB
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