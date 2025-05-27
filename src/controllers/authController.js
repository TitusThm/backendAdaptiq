import { registerUserWithPassword, loginUserWithPassword } from '../services/authService.js';

// HTTP POST /auth/register
export const registerWithPassword = async (req, res) => {
    try {
        const { email, password } = req.body;
        console.log('registerWithPassword', email, password);
        const result = await registerUserWithPassword({ email, password });
        res.status(201).json({
            message: 'User registered successfully',
            ...result
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// HTTP POST /auth/login
export const loginWithPassword = async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await loginUserWithPassword({ email, password });
        res.status(200).json(result);
    } catch (err) {
        res.status(401).json({ message: err.message });
    }
};