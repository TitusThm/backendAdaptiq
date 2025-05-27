import mongoose from "mongoose";

const {Schema} = mongoose;

const userSchema = new Schema({
    firstName: {
        type: String,
        required: false
    },
    lastName: {
        type: String,
        required: false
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
        //required: true,
    },
    password_hash: {
        type: String,
        //required: true,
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
        required: false
    }],
    subscription: {
        type: Schema.Types.ObjectId,
        ref: 'Subscription',
        required: false
    }
}, {
    timestamps: true
});

// Remove sensitive data when converting to JSON
userSchema.methods.toJSON = function() {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

export default mongoose.model("User", userSchema);

