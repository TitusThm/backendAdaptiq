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
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key is not configured');
      return res.status(500).json({ error: 'OpenAI API key is not configured' });
    }

    console.log('Attempting to generate chat response for message:', message);

    try {
      // Test the API key with a simple request first
      const test = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: "test" }],
        max_tokens: 5 // Minimal tokens for testing
      });
      
      console.log('API key test successful');

      // If test passes, proceed with actual request
      const completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: message }],
      });

      const response = completion.choices[0].message.content;
      console.log('Successfully generated response:', response);

      res.json({ response });
    } catch (openaiError) {
      console.error('OpenAI API Error:', openaiError);
      
      // Check specifically for quota errors
      if (openaiError.status === 429) {
        console.error('Quota exceeded error. Current API Key:', process.env.OPENAI_API_KEY.substring(0, 5) + '...');
        return res.status(500).json({ 
          error: 'OpenAI API Quota Exceeded',
          details: 'Please check your API key billing status at https://platform.openai.com/account/billing'
        });
      }
      
      if (openaiError.response) {
        console.error('OpenAI API Error Response:', openaiError.response.data);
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