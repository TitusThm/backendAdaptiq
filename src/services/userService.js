import AuthProvider from "../models/AuthProvider.js";
import Subscription from "../models/Subscription.js";
import User from "../models/User.js";

export const createUser = async (
  email,
  password_hash = null,
  firstName = "",
  lastName = "",
  accessToken = null,
  refreshToken = null,
  provider_id = null,
  provider = "PASSWORD"
) => {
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
      provider_id: provider_id,
      provider: provider,
    }).save();

    user.subscription = subscription._id;
    user.authProviders = [authProvider._id];

    await user.save();
  }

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
