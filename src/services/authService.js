import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Subscription from "../models/Subscription.js";
import AuthProvider from "../models/AuthProvider.js";
import { createUser } from "./userService.js";

export const registerUserWithPassword = async ({
  email,
  password,
  firstName,
  lastName,
}) => {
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
    const newUser = await createUser({
      email,
      password_hash: hashedPassword,
      firstName,
      lastName,
      provider: "PASSWORD",
    });
    console.log("newUser", newUser);

    // 7. Create token
    const token = jwt.sign(
      {
        sub: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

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

    const user = await User.findOne({ email }).populate({
      path: "authProviders", // <-- use the correct field name from your model
      match: { provider: "PASSWORD" },
    });
    console.log("user.authProviders", user?.authProviders);
    console.log("user", user);

    if (!user || !user.authProviders || user.authProviders.length === 0) {
      throw {
        message: "User not found or does not have PASSWORD auth provider",
        code: "USER_NOT_FOUND",
      };
    }

    // 2. Check if password is valid
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    console.log("password", password);
    console.log("user.password_hash", user.password_hash);
    console.log("isPasswordValid", isPasswordValid);

    if (!isPasswordValid) {
      throw {
        message: "Invalid password",
        code: "INVALID_CREDENTIALS",
      };
    }

    return {
      message: "Login successful",
      user: user,
    };
  } catch (err) {
    // If it's already a formatted error, pass it through
    if (err.code) {
      throw err;
    }
    // Otherwise, format it
    throw {
      message: err.message || "Authentication failed",
      code: "AUTH_ERROR",
    };
  }
};
