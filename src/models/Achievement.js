import mongoose from "mongoose";
const {Schema} = mongoose;

//Schema for an achievement earned by a user
const achievementSchema = new Schema({
    name: {
        type: String,
        required: true,
    },
    //Path or identifier for the achievement icon
    icon: {
        type: String,
        required: true,
    },
    achievedAt: {
        type: Date,
        required: true,
    },
    //====Relationships====
    //Link to the user who earned the achievement (required)
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
});

//Export the model for use in other parts of the application
export default mongoose.model("Achievement", achievementSchema);