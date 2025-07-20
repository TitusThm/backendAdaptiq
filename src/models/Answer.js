import mongoose from "mongoose";
const { Schema } = mongoose;

//Schema for storing an individual answer to a training plan questionnaire
const answerSchema = new Schema({
    question: {
        type: String,
        required: true
    },
    answer: {
        type: String,
        required: true
    },

    //Link to the user who submitted the answer
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    //Link to the training plan this answer belongs to
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        required: false
    }
});

//Export the model
export default mongoose.model("Answer", answerSchema);
