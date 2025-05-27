import mongoose from "mongoose";
const { Schema } = mongoose;

const stripePaymentDetailsSchema = new Schema({
    stripeCustomerId: {
        type: String,
        required: true
    },
    stripePaymentMethodId: {
        type: String,
        required: true
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Ensures one-to-one relationship with user
    }
});

export default mongoose.model("StripePaymentDetails", stripePaymentDetailsSchema);
