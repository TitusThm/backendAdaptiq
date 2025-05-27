import mongoose from "mongoose";
const {Schema} = mongoose;

const userSchema = new Schema({
    firstName: {
        type: String,
        required: true,
    },
    lastName: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
    },
    experience: {
        type: String,
        enum: ['BEGINNER', 'MEDIUM', 'ADVANCED'],
        required: true,
    },
    password_hash: {
        type: String,
        required: true,
    },
    password_hash_createdAt: {
        type: Date,
        default: Date.now,
    },
    lastLogin: {
        type: Date,
        default: null,
    }
    ,
    //Relations
    authProviders: [{
        type: Schema.Types.ObjectId,
        ref: 'AuthProvider',
        required: true
    }],
    subscription: {
        type: Schema.Types.ObjectId,
        ref: 'Subscription',
        required: true
    }


});

export default mongoose.model("User", userSchema);

