import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the two subscription types
const SubscriptionType = {
    FREE: 'FREE',
    PREMIUM: 'PREMIUM'
};

//Schema for a user subscription
const subscriptionSchema = new Schema({
    //Type of subscription (free or premium)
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
    //====Relationships====
    //Link to the user who owns the subscription (required), ensures one-to-one relationship
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Ensures one-to-one relationship with user
    }
});

// Export the enum for use in other parts of the application
export const SubscriptionTypes = SubscriptionType;
//Export the model
export default mongoose.model("Subscription", subscriptionSchema);
