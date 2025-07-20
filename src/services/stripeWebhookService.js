import User from "../models/User.js";
import Subscription, { SubscriptionType } from "../models/Subscription.js";
import StripePaymentDetails from "../models/StripePaymentDetails.js";

/**
 * Handles incoming Stripe webhook events for subscription management
 * Events: checkout completion, subscription deletion/updates
 */
export async function processWebhookEvent(event) {
    switch (event.type) {
        case 'checkout.session.completed':
            await processCheckoutSessionCompleted(event.data.object);
            break;

        case 'customer.subscription.deleted':
            await processSubscriptionDeleted(event.data.object);
            break;

        case 'customer.subscription.updated':
            await processSubscriptionUpdated(event.data.object, event.data.previous_attributes);
            break;

        default:
            console.log(`Unhandled event type: ${event.type}`);  
    }
}

/**
 * Handles successful checkout completion by:
 * 1. Creating/updating user's Stripe payment details
 * 2. Activating premium subscription
 * Note: Requires userId in session.metadata
 */
async function processCheckoutSessionCompleted(session) {
    console.log(`Processing checkout session ${session.id}`);
    
    if (session.metadata?.userId) {
        try {
            // Find the user
            const user = await User.findById(session.metadata.userId);
            if (!user) {
                console.error('User not found:', session.metadata.userId);
                return;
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
                    type: SubscriptionType.PREMIUM,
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
}

/**
 * Handles subscription cancellation/expiration
 * - For cancellation: Schedules downgrade at period end
 * - For expiration: Immediately downgrades to free tier
 */
async function processSubscriptionDeleted(deletedSubscription) {
    console.log(`Processing subscription deletion: ${deletedSubscription.id}`);
    
    try {
        // Find the user by Stripe customer ID
        const stripeDetails = await StripePaymentDetails.findOne({
            stripeCustomerId: deletedSubscription.customer
        }).populate('user');

        if (!stripeDetails || !stripeDetails.user) {
            console.error('No user found for customer:', deletedSubscription.customer);
            return;
        }

        // If the subscription was cancelled (not expired), it will have a current_period_end
        if (deletedSubscription.canceled_at && deletedSubscription.current_period_end) {
            // Update subscription to indicate it will become FREE after the current period ends
            await Subscription.findOneAndUpdate(
                { user: stripeDetails.user._id },
                {
                    type: SubscriptionType.PREMIUM, // Keep as PREMIUM until end date
                    endDate: new Date(deletedSubscription.current_period_end * 1000)
                }
            );
            console.log('Successfully scheduled subscription downgrade for:', stripeDetails.user._id);
        } else {
            // If the subscription expired or was immediately cancelled, set to FREE now
            await Subscription.findOneAndUpdate(
                { user: stripeDetails.user._id },
                {
                    type: SubscriptionType.FREE,
                    startDate: new Date(),
                    endDate: null
                }
            );
            console.log('Successfully downgraded user subscription to free:', stripeDetails.user._id);
        }
    } catch (error) {
        console.error('Error handling subscription deletion:', error);
    }
}

/**
 * Handles subscription updates like renewals and scheduled cancellations
 * - For renewals: Removes endDate and updates payment details
 * - For cancellations: Sets endDate to cancel_at timestamp
 */
async function processSubscriptionUpdated(updatedSubscription, previousAttributes) {
    console.log(`Processing subscription update: ${updatedSubscription.id}`);
    
    try {
        // Find the user by Stripe customer ID
        const stripeDetails = await StripePaymentDetails.findOne({
            stripeCustomerId: updatedSubscription.customer
        }).populate('user');

        if (!stripeDetails || !stripeDetails.user) {
            console.error('No user found for customer:', updatedSubscription.customer);
            return;
        }

        // Handle subscription renewal or cancellation
        if (updatedSubscription.status === 'active') {
            const previousAttrs = previousAttributes || {};
            
            // Check if this is a renewal (previously was set to cancel)
            if (previousAttrs.cancel_at_period_end === true && 
                !updatedSubscription.cancel_at_period_end) {
                console.log('Subscription renewed for user:', stripeDetails.user._id);
                
                // Update subscription details
                await Subscription.findOneAndUpdate(
                    { user: stripeDetails.user._id },
                    {
                        type: SubscriptionType.PREMIUM,
                        startDate: new Date(updatedSubscription.start_date * 1000), // Convert from seconds (stripe format) to milliseconds
                        endDate: null // Remove end date since subscription was renewed
                    }
                );

                // Update stripe payment details (in case anything changed)
                await StripePaymentDetails.findOneAndUpdate(
                    { user: stripeDetails.user._id },
                    {
                        stripeCustomerId: updatedSubscription.customer,
                        stripePaymentMethodId: updatedSubscription.default_payment_method,
                    }
                );

                console.log('Successfully processed subscription renewal for:', stripeDetails.user._id);
            } else if (updatedSubscription.cancel_at_period_end) {
                // Subscription is being cancelled at period end
                console.log('Subscription scheduled for cancellation for user:', stripeDetails.user._id);
                console.log('Cancel at:', new Date(updatedSubscription.cancel_at * 1000));
                
                // Update subscription with end date from cancel_at
                await Subscription.findOneAndUpdate(
                    { user: stripeDetails.user._id },
                    {
                        type: SubscriptionType.PREMIUM,
                        endDate: new Date(updatedSubscription.cancel_at * 1000) // Use cancel_at for the end date
                    }
                );
                console.log('Successfully set subscription end date for:', stripeDetails.user._id);
            }
        }
    } catch (error) {
        console.error('Error handling subscription update:', error);
    }
} 