import AuthProvider from "../models/AuthProvider.js";
import Subscription from "../models/Subscription.js";
import User from "../models/User.js";
import ProfilePicture from "../models/ProfilePicture.js";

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
  try {
    // Find existing user by email
    let user = await User.findOne({ email });
    let authProvider;

    if (user) {
      // User exists, check if this provider is already linked
      authProvider = await AuthProvider.findOne({
        user: user._id,
        provider: provider,
      });

      if (authProvider) {
        // Update existing auth provider
        authProvider = await AuthProvider.findOneAndUpdate(
          { user: user._id, provider: provider },
          {
            accessToken: accessToken,
            refreshToken: refreshToken,
            expiresAt: expiresAt,
            provider_id: provider_id,
          },
          { new: true }
        );
      } else {
        // Create new auth provider for existing user
        authProvider = await new AuthProvider({
          user: user._id,
          accessToken: accessToken,
          refreshToken: refreshToken,
          expiresAt: expiresAt,
          provider_id: provider_id,
          provider: provider,
        }).save();

        // Add new provider to user's authProviders array
        user.authProviders.push(authProvider._id);
        await user.save();
      }

      // Update user info if provided
      if (firstName || lastName) {
        user.firstName = firstName || user.firstName;
        user.lastName = lastName || user.lastName;
        if (password_hash) {
          user.password_hash = password_hash;
          user.password_hash_createdAt = new Date();
        }
        await user.save();
      }
    } else {
      // Create new user
      user = new User({
        email,
        password_hash,
        firstName,
        lastName,
      });

      // Create subscription
      const subscription = await new Subscription({
        user: user._id,
        type: "FREE",
        startDate: new Date(),
      }).save();

      // Create auth provider
      authProvider = await new AuthProvider({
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

    return user;
  } catch (error) {
    console.error("Create user error:", error);
    throw {
      message: error.message || "Failed to create/update user",
      code: error.code || "USER_CREATION_ERROR",
    };
  }
};

export const getUserByProvider = async (email, provider) => {
  try {
    console.log("Getting user by provider:", email, provider);

    const user = await User.findOne({ email })
      .populate({
        path: "authProviders",
        match: { provider: provider },
      })
      .populate("subscription")
      .populate("profilePicture");

    if (!user) {
      throw {
        message: "User not found",
        code: "USER_NOT_FOUND",
      };
    }

    // For password provider, check password_hash
    if (provider === "PASSWORD" && !user.password_hash) {
      throw {
        message: "No password set for this account",
        code: "NO_PASSWORD_AUTH",
      };
    }

    // For other providers, check if the provider exists in authProviders
    if (
      provider !== "PASSWORD" &&
      (!user.authProviders || user.authProviders.length === 0)
    ) {
      throw {
        message: `No ${provider} authentication found for this account`,
        code: "NO_PROVIDER_AUTH",
      };
    }

    return user;
  } catch (error) {
    console.error("Get user by provider error:", error);
    throw {
      message: error.message || "Failed to get user",
      code: error.code || "USER_FETCH_ERROR",
    };
  }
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
    })
    .populate({
      path: "subscription",
      model: "Subscription",
      select: "type startDate endDate",
    });

  // Check if subscription is active and update if needed
  if (user?.subscription) {
    await user.subscription.isActive();
  }

  return user;
};

export const deleteUser = async (userId) => {
  const user = await User.findById(userId)
    .populate("profilePicture")
    .populate("authProviders")
    .populate("subscription");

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


export const addUserAuthProvider = async ({
  newAuthProvider
}) => {
  try {
    console.log("called add auth provider")
    console.log(newAuthProvider);
    const userId = newAuthProvider.user
    const provider =  newAuthProvider.provider
    const accessToken = newAuthProvider.accessToken = null
    const refreshToken = newAuthProvider.refreshToken = null
    const expiresAt = newAuthProvider.expiresAt = null
    const provider_id = newAuthProvider.provider_id = null
    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      throw {
        message: "User not found",
        code: "USER_NOT_FOUND",
      };
    }

    // Check if this provider is already linked
    let authProvider = await AuthProvider.findOne({
      user: userId,
      provider: provider,
    });

    if (authProvider) {
      // Update existing auth provider
      authProvider = await AuthProvider.findOneAndUpdate(
        { user: userId, provider: provider },
        {
          accessToken: accessToken,
          refreshToken: refreshToken,
          expiresAt: expiresAt,
          provider_id: provider_id,
        },
        { new: true }
      );
    } else {
      // Create new auth provider for user
      authProvider = await new AuthProvider({
        user: userId,
        accessToken: accessToken,
        refreshToken: refreshToken,
        expiresAt: expiresAt,
        provider_id: provider_id,
        provider: provider,
      }).save();
      // Add new provider to user's authProviders array
      console.log("pushed new auth provider")
      user.authProviders.push(authProvider._id);
      await user.save();
    }

    // Optionally, return the updated user with populated authProviders
    const updatedUser = await User.findById(userId).populate('authProviders');
    return updatedUser;
  } catch (error) {
    console.error("Add user auth provider error:", error);
    throw {
      message: error.message || "Failed to add/update user auth provider",
      code: error.code || "USER_AUTH_PROVIDER_ERROR",
    };
  }
};
