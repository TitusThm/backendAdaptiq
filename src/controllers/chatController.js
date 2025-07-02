import OpenAI from 'openai';
import dotenv from 'dotenv';

// Ensure environment variables are loaded
dotenv.config();

// Log API key presence (not the actual key)
console.log('OpenAI API Key status:', process.env.OPENAI_API_KEY ? 'Present' : 'Missing');
console.log('OpenAI API Key length:', process.env.OPENAI_API_KEY ? process.env.OPENAI_API_KEY.length : 0);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const generateChatResponse = async (req, res) => {
  try {
    // You can optionally use req.body for dynamic input, or just use the static prompt for now
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key is not configured');
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    const { message } = req.body;

    try {
      // Use the OpenAI responses.create API with a prompt ID
      const response = await openai.responses.create({
        prompt: {
          id: "pmpt_6863f65e8d388195879d55045a15cfab07d55f0b2d1d887d",
          version: "4",
          variables: {
            user_question: message
          }
        }
      });
      console.log('Successfully generated response:', response);
      res.json({ response });
    } catch (openaiError) {
      console.error('OpenAI API Error:', openaiError);
      if (openaiError.status === 429) {
        return res.status(500).json({ 
          error: 'OpenAI API Quota Exceeded',
          details: 'Please check your API key billing status at https://platform.openai.com/account/billing'
        });
      }
      if (openaiError.response) {
        return res.status(500).json({ 
          error: 'OpenAI API Error',
          details: openaiError.response.data.error?.message || openaiError.response.data
        });
      } else {
        return res.status(500).json({ 
          error: 'Failed to communicate with OpenAI API',
          details: openaiError.message
        });
      }
    }
  } catch (error) {
    console.error('General Error in generateChatResponse:', error);
    res.status(500).json({ 
      error: 'Failed to generate response',
      details: error.message
    });
  }
}; 