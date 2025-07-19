import stripe from "./stripe.js";
import User from "../models/User.js";

/**
 * Create a Stripe checkout session for subscription
 * @param {string} userId - The ID of the authenticated user
 * @returns {object} Object containing the checkout session URL
 */
export async function createStripeCheckoutSession(userId) {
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

    return { url: session.url };
}

/**
 * Create a Stripe customer portal session
 * @param {string} userId - The ID of the authenticated user
 * @returns {object} Object containing the portal session URL
 */
export async function createStripePortalSession(userId) {
    // Get the user's Stripe customer ID
    const user = await User.findById(userId)
        .populate('stripePaymentDetails');
        
    if (!user?.stripePaymentDetails?.stripeCustomerId) {
        throw new Error('No Stripe customer found for this user');
    }

    // Create a Stripe customer portal session
    const session = await stripe.billingPortal.sessions.create({
        customer: user.stripePaymentDetails.stripeCustomerId,
        return_url: `${process.env.FRONTEND_URL}/profile`,
    });

    return { url: session.url };
} 