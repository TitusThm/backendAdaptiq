import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Subscription from "../models/Subscription.js";
import AuthProvider from "../models/AuthProvider.js";
import passport from "passport";
import GoogleStrategy from "passport-google-oauth20";

export const registerUserWithPassword = async ({ email, password }) => {
  try {
    // 1. Check for existing user
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      const error = new Error("User already exists");
      error.code = "USER_ALREADY_EXISTS";
      throw error;
    }
    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 3. Create User (initially without subscription/authProviders)
    const newUser = new User({
      email,
      password_hash: hashedPassword,
    });

    // 4. Create Subscription referencing the user
    const subscription = await new Subscription({
      user: newUser._id,
      type: "FREE",
      startDate: new Date(),
    }).save();

    // 5. Create AuthProvider referencing the user
    const authProvider = await new AuthProvider({
      user: newUser._id,
      provider: "PASSWORD",
    }).save();

    // 6. Update User with relations
    newUser.subscription = subscription._id;
    newUser.authProviders = [authProvider._id];

    await newUser.save();

    // 7. Create token
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });

    return {
      message: "User registered successfully",
      token,
      user: newUser,
    };
  } catch (err) {
    throw {
      message: err.message || "Registration failed",
      code: err.code || "REGISTRATION_FAILED",
    };
  }
};

export const loginUserWithPassword = async ({ email, password }) => {
  try {
    // 1. Check if user exists
    console.log("loginUserWithPassword", email, password);
    const user = await User.findOne({ email });

    if (!user) {
      const error = new Error("User not found");
      error.code = "USER_NOT_FOUND";
      throw error;
    }

    // 2. Check if password is valid
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    console.log("isPasswordValid", isPasswordValid);

    if (!isPasswordValid) {
      const error = new Error("Invalid password");
      error.code = "INVALID_CREDENTIALS";
      throw error;
    }

    // 3. Create a token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "24h",
    });

    return {
      message: "Login successful",
      token,
      user: user,
    };
  } catch (err) {
    throw {
      message: err.message || "Server error",
      code: err.code || "SERVER_ERROR",
    };
  }
};
