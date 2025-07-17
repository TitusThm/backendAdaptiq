import * as chatService from '../services/chatService.js';

// Log API key status on startup
const apiKeyStatus = chatService.getApiKeyStatus();
console.log('OpenAI API Key status:', apiKeyStatus.present ? 'Present' : 'Missing');

export const generateChatResponse = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const response = await chatService.generateChatResponse(message);
    res.json({ response });
  } catch (error) {
    console.error('Controller: Error generating chat response:', error);
    
    // Handle OpenAI SDK errors directly
    if (error.status === 401) {
      return res.status(500).json({ 
        error: 'OpenAI API key is invalid or not configured',
        details: error.message
      });
    }
    
    if (error.status === 429) {
      return res.status(500).json({ 
        error: 'OpenAI API Quota Exceeded',
        details: 'Please check your API key billing status at https://platform.openai.com/account/billing'
      });
    }
    
    if (error.status >= 400 && error.status < 500) {
      return res.status(400).json({ 
        error: 'OpenAI API Error',
        details: error.message
      });
    }
    
    if (error.status >= 500) {
      return res.status(500).json({ 
        error: 'OpenAI API Server Error',
        details: error.message
      });
    }
    
    // Handle service layer validation errors
    if (error.message === 'Message is required and must be a string') {
      return res.status(400).json({ error: error.message });
    }
    
    // Generic error handling
    res.status(500).json({ 
      error: 'Failed to generate response',
      details: error.message
    });
  }
}; 