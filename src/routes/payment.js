import express from "express";
import stripe from "../services/stripe.js";

const router = express.Router();

// POST request to create a new stripe checkout session
// It's used to redirect the user to Stripe's hosted payment page.
router.post("/create-checkout-session", async (req, res) => {
    try {
    const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'subscription',

        line_items: [
            {
                price: 'price_1RWETCPs998aXePCEHLtPTwl',
                quantity: 1,
            },
        ],
        // After a successful payment, Stripe will redirect to this URL
        // TODO: Make sure the success page exists in the frontend
        success_url: `${process.env.FRONTEND_URL}/success`,

        // If the user cancels the payment, they'll be redirected here
        // TODO: Create a cancel page in the frontend too
        cancel_url: `${process.env.FRONTEND_URL}/cancel`,
    });

    // Send the URL to the frontend to redirect the user to Stripe's hosted payment page.
    res.json({ url: session.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
});

export default router;