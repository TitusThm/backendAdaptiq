import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Subscription from '../models/Subscription.js';
import StripePaymentDetails from '../models/StripePaymentDetails.js';

dotenv.config();

async function checkSubscription() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        // Find user by email
        const user = await User.findOne({ email: 'test@test.de' })
            .populate('subscription')
            .populate('stripePaymentDetails');

        console.log('User:', {
            id: user._id,
            email: user.email,
            subscription: {
                type: user.subscription?.type,
                endDate: user.subscription?.endDate,
                startDate: user.subscription?.startDate
            },
            stripeDetails: {
                customerId: user.stripePaymentDetails?.stripeCustomerId
            }
        });

        await mongoose.disconnect();
    } catch (error) {
        console.error('Error:', error);
    }
}

checkSubscription(); 