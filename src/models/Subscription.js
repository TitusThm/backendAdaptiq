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

// Method to check if subscription is active
subscriptionSchema.methods.isActive = async function() {
    // If type is FREE, it's always active
    if (this.type === SubscriptionType.FREE) return true;
    
    // If PREMIUM and no endDate, it's active
    if (this.type === SubscriptionType.PREMIUM && !this.endDate) return true;
    
    // If PREMIUM with endDate, check if current date is before endDate
    if (this.type === SubscriptionType.PREMIUM && this.endDate) {
        const isExpired = new Date() >= this.endDate;
        if (isExpired) {
            this.type = SubscriptionType.FREE;
            this.endDate = null;
            await this.save();
        }
        return !isExpired;
    }
    
    return false;
};

// Pre-save middleware to automatically downgrade expired subscriptions
subscriptionSchema.pre('save', function(next) {
    if (this.type === SubscriptionType.PREMIUM && this.endDate && new Date() >= this.endDate) {
        this.type = SubscriptionType.FREE;
        this.endDate = null;
    }
    next();
});

// Export the enum and model
export { SubscriptionType };
export default mongoose.model("Subscription", subscriptionSchema);
