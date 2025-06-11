import mongoose from "mongoose";
const { Schema } = mongoose;

//Schema for storing an individual answer to a training plan questionnaire.
const answerSchema = new Schema({
    question: {
        type: String,
        required: true
    },
    answer: {
        type: String,
        required: true
    },
    //====Relationships====
    //Link to the user who submitted the answer
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    //Link to the training plan this answer belongs to (required)
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        required: true
    }
});

//Export the model
export default mongoose.model("Answer", answerSchema);
