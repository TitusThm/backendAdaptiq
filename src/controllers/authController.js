import {
  registerUserWithPassword,
  loginUserWithPassword,
} from "../services/authService.js";
import jwt from "jsonwebtoken";

// HTTP POST /auth/register
export const registerWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("registerWithPassword", email, password);
    const result = await registerUserWithPassword({ email, password });
    res.status(201).json({
      message: "User registered successfully",
      ...result,
    });
  } catch (err) {
    res.status(400).json({ error: err });
  }
};

// HTTP POST /auth/login
export const loginWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await loginUserWithPassword({ email, password });
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ error: err });
  }
};

// Function to handle Google OAuth callback
export const googleCallback = (req, res) => {
  try {
    // Generate a JWT token after successful authentication
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });

    // Redirect to frontend with the token as a query parameter
    res.redirect(`http://localhost:5173/login?token=${token}`);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
