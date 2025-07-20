import Stripe from "stripe";
import dotenv from "dotenv";
import * as stripeWebhookService from '../services/stripeWebhookService.js';

dotenv.config();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Handles incoming Stripe webhook events.
 * Verifies signature and delegates to webhook service for processing.
 */

export const handleWebhook = async (req, res) => {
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

    try {
        await stripeWebhookService.processWebhookEvent(event);
    } catch (error) {
        console.error('Error processing webhook event:', error);
    }

    // Send response
    console.log('Webhook processed successfully');
    res.status(200).json({received: true});
}; 