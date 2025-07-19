import * as paymentService from '../services/paymentService.js';

// POST request to create a new stripe checkout session
export const createCheckoutSession = async (req, res) => {
    try {
        // Get userId from the JWT token's sub field
        const userId = req.user.sub;
        console.log('Creating checkout session for user:', userId);
    
        const result = await paymentService.createStripeCheckoutSession(userId);
        
        // Send the URL to the frontend to redirect the user to Stripe's hosted payment page.
        res.json({ url: result.url });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        console.error("Full error object:", error); // fürs Debuggen wichtig
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
};

// POST request to create a customer portal session
export const createPortalSession = async (req, res) => {
    try {
        const userId = req.user.sub;
        
        const result = await paymentService.createStripePortalSession(userId);

        res.json({ url: result.url });
    } catch (error) {
        console.error('Error creating portal session:', error);
        
        // Handle specific service layer errors
        if (error.message === 'No Stripe customer found for this user') {
            return res.status(400).json({ error: error.message });
        }
        
        res.status(500).json({ 
            error: 'Failed to create portal session' 
        });
    }
}; 