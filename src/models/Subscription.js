import mongoose from "mongoose";
const { Schema } = mongoose;

const SubscriptionType = {
    FREE: 'FREE',
    PREMIUM: 'PREMIUM'
};

const subscriptionSchema = new Schema({
    type: {
        type: String,
        enum: Object.values(SubscriptionType),
        required: true
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        //required: true
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Ensures one-to-one relationship with user
    }
});

// Export the enum for use in other parts of the application
export const SubscriptionTypes = SubscriptionType;

export default mongoose.model("Subscription", subscriptionSchema);
