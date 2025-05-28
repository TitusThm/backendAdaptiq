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
  let user = await User.findOne({ email });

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
