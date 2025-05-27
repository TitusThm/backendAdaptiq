import mongoose from "mongoose";
const { Schema } = mongoose;

const answerSchema = new Schema({
    question: {
        type: String,
        required: true
    },
    answer: {
        type: String,
        required: true
    },
    trainingPlan: {
        type: Schema.Types.ObjectId,
        ref: 'TrainingPlan',
        required: true
    }
});

export default mongoose.model("Answer", answerSchema);
