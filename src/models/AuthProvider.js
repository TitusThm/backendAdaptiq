import mongoose from "mongoose";
const { Schema } = mongoose;

const ProviderType = {
    GOOGLE: 'GOOGLE',
    STRAVA: 'STRAVA',
    PASSWORD: 'PASSWORD'
};

const authProviderSchema = new Schema({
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
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
});

// Export the enum for use in other parts of the application
export const ProviderTypes = ProviderType;

export default mongoose.model("AuthProvider", authProviderSchema);
