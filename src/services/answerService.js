import Answer from '../models/Answer.js';
import User from '../models/User.js';


class AnswerService {

  //Delete all answers for a specific user
  async deleteUserAnswers(userId) {
    try {
      await Answer.deleteMany({ user: userId });
    } catch (error) {
      throw new Error(`Failed to delete user answers: ${error.message}`);
    }
  }

  //Check if a user has any answers
  async hasUserAnswers(userId) {
    try {
      //Check if the user has completed the questionnaire
      const done = await User.hasCompletedQuestionnaire(userId);
      return done;
    } catch (error) {
      throw new Error(`Failed to check user answers: ${error.message}`);
    }
  }


  //Get all answers for a specific user
  async getUserAnswers(userId) {
    try {
      //Call the db to get the answers by the userId
      const answers = await Answer.find({ user: userId });
      return answers;
    } catch (error) {
      throw new Error(`Failed to fetch user answers: ${error.message}`);
    }
  }

  //Create and store answers for a training plan's questionnaire
  async createAnswers(answers) {
    try {
      // Validate answer format and required fields
      this.validateAnswers(answers);
      
      // Insert the answers into the database
      const savedAnswers = await Answer.insertMany(answers);
      return savedAnswers;
    } catch (error) {
      throw new Error(`Failed to create answers: ${error.message}`);
    }
  }

  //Validate array of questionnaire answers
  validateAnswers(answers) {
    if (!Array.isArray(answers)) {
      throw new Error('Answers must be provided as an array');
    }

    const invalidAnswers = answers.filter(answer => 
      !answer || 
      !answer.question || 
      !answer.answer
    );

    if (invalidAnswers.length > 0) {
      throw new Error('Invalid answer format');
    }
  }
}

export default new AnswerService(); 