import mongoose from "mongoose";
const { Schema } = mongoose;

const profilePictureSchema = new Schema({
    filepath: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Ensures one picture per user
    }
});

export default mongoose.model("ProfilePicture", profilePictureSchema); 