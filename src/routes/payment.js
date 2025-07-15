import express from "express";
import stripe from "../services/stripe.js";
import { verifyToken } from "../middleware/verifyToken.js";
import User from "../models/User.js";

const router = express.Router();

// POST request to create a new stripe checkout session
// It's used to redirect the user to Stripe's hosted payment page.
router.post("/create-checkout-session", verifyToken, async (req, res) => {
    try {
        // Get userId from the JWT token's sub field
        const userId = req.user.sub;
        console.log('Creating checkout session for user:', userId);
    
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',

            line_items: [
                {
                    price: 'price_1Rl3KdPs998aXePCimUsS2df',
                    quantity: 1,
                },
            ],
            // After a successful payment, Stripe will redirect to this URL
            success_url: `${process.env.FRONTEND_URL}/success`,
            // If the user cancels the payment, they'll be redirected here
            // After a user cancels the payment, they'll be redirected here
            cancel_url: `${process.env.FRONTEND_URL}/cancel`,

            metadata: {
                userId: userId,
            },
        });
    
        // more detailed logging
        console.log('Created Checkout Session with full details:');
        console.log(JSON.stringify({
            sessionId: session.id,
            metadata: session.metadata,
            userId: userId,
            fullSession: session
        }, null, 2));

        // Send the URL to the frontend to redirect the user to Stripe's hosted payment page.
        res.json({ url: session.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        console.error("Full error object:", error); // fürs Debuggen wichtig
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
});

// POST request to create a customer portal session
router.post("/create-portal-session", verifyToken, async (req, res) => {
    try {
        const userId = req.user.sub;
        
        // Get the user's Stripe customer ID
        const user = await User.findById(userId)
            .populate('stripePaymentDetails');
            
        if (!user?.stripePaymentDetails?.stripeCustomerId) {
            return res.status(400).json({ 
                error: 'No Stripe customer found for this user' 
            });
        }

        // Create a Stripe customer portal session
        const session = await stripe.billingPortal.sessions.create({
            customer: user.stripePaymentDetails.stripeCustomerId,
            return_url: `${process.env.FRONTEND_URL}/profile`,
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error('Error creating portal session:', error);
        res.status(500).json({ 
            error: 'Failed to create portal session' 
        });
    }
});

export default router;