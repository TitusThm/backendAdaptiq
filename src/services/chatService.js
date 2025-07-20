import OpenAI from 'openai';
import dotenv from 'dotenv';

// Ensure environment variables are loaded
dotenv.config();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const generateChatResponse = async (message) => {
  if (!message || typeof message !== 'string') {
    throw new Error('Message is required and must be a string');
  }

  try {
    // Call the OpenAI API to generate a response with the prompt id
    const response = await openai.responses.create({
      prompt: {
        id: "pmpt_6863f65e8d388195879d55045a15cfab07d55f0b2d1d887d",
        version: "4",
        variables: {
          user_question: message
        }
      }
    });

    console.log('Service: Successfully generated OpenAI response');
    return response;
  } catch (openaiError) {
    console.error('OpenAI API Error:', openaiError);
    throw openaiError;
  }
};
