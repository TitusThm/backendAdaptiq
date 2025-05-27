import mongoose from "mongoose";
const { Schema } = mongoose;

//Schema for a user's profile picture
const profilePictureSchema = new Schema({
    //Path/URL to the profile picture file
    filepath: {
        type: String,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    //====Relationships====
    //Associated user (one-to-one relationship)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true  // Ensures one picture per user
    }
});

//Export the model
export default mongoose.model("ProfilePicture", profilePictureSchema); 