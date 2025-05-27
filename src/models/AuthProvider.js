import mongoose from "mongoose";
const { Schema } = mongoose;

//Enum representing the supported authentication providers
const ProviderType = {
    GOOGLE: 'GOOGLE',
    STRAVA: 'STRAVA',
    PASSWORD: 'PASSWORD'
};

//Schema for an authentication provider
const authProviderSchema = new Schema({
    //Type of authentication provider
    provider: {
        type: String,
        enum: Object.values(ProviderType),
        required: true
    },
    accessToken: {
        type: String
    },
    refreshToken: {
        type: String
    },
    expiresAt: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    //====Relationships====
    //Associated user (each auth provider belongs to exactly one user)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
});

// Export the enum and the model for use in other parts of the application
export const ProviderTypes = ProviderType;

export default mongoose.model("AuthProvider", authProviderSchema);
