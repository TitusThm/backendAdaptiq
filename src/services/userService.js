import AuthProvider from "../models/AuthProvider.js";
import Subscription from "../models/Subscription.js";
import User from "../models/User.js";
import ProfilePicture from "../models/ProfilePicture.js";
import bcrypt from "bcrypt";

export const createUser = async ({
  email,
  password_hash = null,
  firstName = "",
  lastName = "",
  accessToken = null,
  refreshToken = null,
  expiresAt = null,
  provider_id = null,
  provider = "PASSWORD",
}) => {
  let user = await User.findOne({ email }).populate({
    path: "authProviders", // <-- use the correct field name from your model
    match: { provider: provider },
  });

  if (!user) {
    user = new User({
      email,
      password_hash,
      firstName,
      lastName,
    });

    const subscription = await new Subscription({
      user: user._id,
      type: "FREE",
      startDate: new Date(),
    }).save();

    const authProvider = await new AuthProvider({
      user: user._id,
      accessToken: accessToken,
      refreshToken: refreshToken,
      expiresAt: expiresAt,
      provider_id: provider_id,
      provider: provider,
    }).save();

    user.subscription = subscription._id;
    user.authProviders = [authProvider._id];

    await user.save();
  }

  const authProvider = await AuthProvider.findOneAndUpdate(
    { user: user._id, provider: provider },
    {
      accessToken: accessToken,
      refreshToken: refreshToken,
      expiresAt: expiresAt,
    }
  );
  console.log("authProvider", authProvider);

  return user;
};

export const getUserByProvider = async (email, provider) => {
  console.log("getUserByProvider", email, provider);
  const user = await User.findOne({ email }).populate({
    path: "authProviders", // <-- use the correct field name from your model
    match: { provider: provider },
  });

  if (!user || !user.authProviders || user.authProviders.length === 0) {
    throw {
      message: "User not found or does not have PASSWORD auth provider",
      code: "USER_NOT_FOUND",
    };
  }

  return user;
};

export const setPictureUrl = async (userId, url) => {
  console.log("setPictureUrl", userId, url);

  try {
    // First, check if user exists
    const user = await User.findById(userId);
    if (!user) {
      throw {
        message: "User not found",
        code: "USER_NOT_FOUND",
      };
    }

    // Create or update profile picture
    const profilePicture = await ProfilePicture.findOneAndUpdate(
      { user: userId },
      { filepath: url },
      {
        new: true,
        upsert: true, // Create if doesn't exist
      }
    );

    // Update user's profilePicture reference
    user.profilePicture = profilePicture._id;
    await user.save();

    return {
      user,
      profilePicture,
    };
  } catch (err) {
    throw {
      message: err.message || "Failed to set profile picture",
      code: err.code || "PROFILE_PICTURE_ERROR",
    };
  }
};

export const getUser = async (userId) => {
  const user = await User.findById(userId)
    .populate({
      path: "profilePicture",
      model: "ProfilePicture",
      select: "filepath",
    })
    .populate({
      path: "authProviders",
      model: "AuthProvider",
      select: "provider",
    });
  return user;
};

export const deleteUser = async (userId) => {
  const user = await User.findById(userId)
    .populate("profilePicture")
    .populate("authProviders")
    .populate("subscription"); // TODO: CANCEL SUBSCRIPTION

  if (!user) {
    throw {
      message: "User not found",
      code: "USER_NOT_FOUND",
    };
  }

  try {
    // 1. Delete profile picture file from Cloud Storage
    if (user.profilePicture?.filepath) {
      const { deleteProfilePicture } = await import("./cloudStorageService.js");
      await deleteProfilePicture(user.profilePicture.filepath);
    }

    // 2. Delete ProfilePicture document
    if (user.profilePicture) {
      await ProfilePicture.findByIdAndDelete(user.profilePicture._id);
    }

    // 3. Delete AuthProvider documents
    if (user.authProviders && user.authProviders.length > 0) {
      const authProviderIds = user.authProviders.map((ap) => ap._id);
      await AuthProvider.deleteMany({ _id: { $in: authProviderIds } });
    }

    // 4. Delete Subscription document
    if (user.subscription) {
      await Subscription.findByIdAndDelete(user.subscription._id);
    }

    // 5. Finally delete the user
    await user.deleteOne();

    return {
      success: true,
      message: "User and all related data deleted successfully",
    };
  } catch (error) {
    console.error("Error during cascading delete:", error);
    throw {
      message: "Failed to delete user and related data",
      code: "DELETE_CASCADE_ERROR",
      originalError: error.message,
    };
  }
};

export const changePassword = async (userId, oldPassword, newPassword) => {
  // Find the user and include the password field
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw {
      message: "User not found",
      code: "USER_NOT_FOUND",
    };
  }

  // Check if user has a local password (not just OAuth)
  if (!user.password) {
    throw {
      message: "Cannot change password for OAuth-only accounts",
      code: "OAUTH_ONLY_ACCOUNT",
    };
  }

  // Verify old password
  const isOldPasswordValid = await bcrypt.compare(oldPassword, user.password);
  if (!isOldPasswordValid) {
    throw {
      message: "Current password is incorrect",
      code: "INVALID_OLD_PASSWORD",
    };
  }

  // Validate new password
  if (newPassword.length < 8) {
    throw {
      message: "New password must be at least 8 characters long",
      code: "PASSWORD_TOO_SHORT",
    };
  }

  // Hash new password
  const saltRounds = 12;
  const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

  // Update user's password
  await User.findByIdAndUpdate(userId, {
    password: hashedNewPassword,
    updatedAt: new Date(),
  });

  return {
    success: true,
    message: "Password changed successfully",
  };
};
