import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createUser } from "./userService.js";
import nodemailer from "nodemailer";

// register user w password in the db
export const registerUserWithPassword = async ({
  email,
  password,
  firstName,
  lastName,
}) => {
  try {
    console.log("registerUserWithPassword", email, password);
    // 1. Check for existing user
    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser.password_hash) {
      const error = new Error("User already exists");
      error.code = "USER_ALREADY_EXISTS";
      throw error;
    }
    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    console.log("hashedPassword", hashedPassword);

    // 3. Create User (initially without subscription/authProviders)
    const newUser = await createUser({
      email,
      password_hash: hashedPassword,
      firstName,
      lastName,
      provider: "PASSWORD",
    });
    console.log("newUser", newUser);

    // 4. Create token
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

// login user with password
export const loginUserWithPassword = async ({ email, password }) => {
  try {
    // 1. Check if user exists
    console.log("loginUserWithPassword", email, password);

    const user = await User.findOne({ email }).populate({
      path: "authProviders", // <-- use the correct field name from your model
      match: { provider: "PASSWORD" },
    });
    console.log("user.password_hash", user?.password_hash);
    console.log("user", user);

    if (!user || !user.password_hash) {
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

// forgot password handler sending email
export const forgotPassword = async ({ email }) => {
  try {
    // 1. Find user
    const user = await User.findOne({ email });
    console.log("user", user);
    if (!user) {
      throw {
        message:
          "If a user with this email exists, they will receive a password reset link.",
        code: "NO_USER_FOUND",
      };
    }

    // 2. Generate reset token
    const token = jwt.sign(
      {
        sub: user._id,
        email: user.email,
        type: "password_reset",
      },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    // 3. Setup email transport
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_APP_PASSWORD,
      },
    });

    // 4. Configure email
    const mailOptions = {
      from: process.env.EMAIL,
      to: email,
      subject: "Reset Your Password - AdaptiQ",
      html: `
        <h1>Reset Your Password</h1>
        <p>You requested to reset your password. Click the link below to proceed:</p>
        <a href="${process.env.FRONTEND_URL}/reset-password/${token}">Reset Password</a>
        <p>This link will expire in 10 minutes.</p>
        <p>If you didn't request this, you can safely ignore this email.</p>
      `,
    };

    // 5. Send email
    await transporter.sendMail(mailOptions);

    // 6. Return success (we don't want to reveal if the user exists or not)
    return {
      message:
        "If a user with this email exists, they will receive a password reset link.",
      code: "EMAIL_SENT",
    };
  } catch (error) {
    // Log the actual error for debugging but don't expose it
    console.error("Password reset error:", error);

    // Always return the same message to prevent user enumeration
    return {
      message:
        "If a user with this email exists, they will receive a password reset link.",
      code: error.code || "EMAIL_SENT",
    };
  }
};

// reset password and store new one
export const resetPassword = async ({ newPassword, email }) => {
  try {
    // 1. Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      throw {
        message: "Invalid reset request",
        code: "INVALID_RESET",
      };
    }

    // 2. Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 3. Update user password
    user.password_hash = hashedPassword;
    await user.save();

    return {
      message: "Password reset successful",
      code: "PASSWORD_RESET_SUCCESS",
    };
  } catch (error) {
    console.error("Reset password service error:", error);
    throw {
      message: error.message || "Failed to reset password",
      code: error.code || "RESET_FAILED",
    };
  }
};

// change password
export const changePassword = async ({ email, newPassword }) => {
  try {
    console.log("Attempting to change password for email:", email);

    const user = await User.findOne({ email });
    if (!user) {
      throw {
        message: "User not found",
        code: "USER_NOT_FOUND",
      };
    }

    console.log("User found, hashing new password");
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update both password hash and timestamp
    user.password_hash = hashedPassword;
    user.password_hash_createdAt = new Date();

    console.log("Saving user with new password hash");
    const savedUser = await user.save();

    if (!savedUser.password_hash === hashedPassword) {
      console.error("Password hash mismatch after save!");
      throw {
        message: "Failed to update password",
        code: "PASSWORD_UPDATE_FAILED",
      };
    }

    console.log("Password successfully updated");
    return {
      message: "Password changed successfully",
      code: "PASSWORD_CHANGED_SUCCESS",
    };
  } catch (error) {
    console.error("Change password service error:", error);
    throw {
      message: error.message || "Failed to change password",
      code: error.code || "CHANGE_PASSWORD_FAILED",
    };
  }
};
