import { getUser } from "../services/userService.js";

export const getUserController = async (req, res) => {
  console.log("getUserController", req.user.sub);

  const user = await getUser(req.user.sub);
  res.json(user);
};
