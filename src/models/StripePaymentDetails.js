import mongoose from "mongoose";
const { Schema } = mongoose;

//Schema for a user's stripe payment details
const stripePaymentDetailsSchema = new Schema({
    //Stripe customer ID (used for identifying the user in Stripe)
    stripeCustomerId: {
        type: String,
        required: true
    },
    stripePaymentMethodId: {
        type: String,
        required: true
    },
    //====Relationships====
    //Associated user (one-to-one relationship)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true 
    }
});

//Export the model
export default mongoose.model("StripePaymentDetails", stripePaymentDetailsSchema);
