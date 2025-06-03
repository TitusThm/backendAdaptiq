import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  try {
    // Get token from the Authorization header
    const authHeader = req.headers["authorization"];
    //console.log("Auth header length:", authHeader?.length);
    //console.log("Auth header start:", authHeader?.substring(0, 20) + "...");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "No token provided or invalid format",
        code: "NO_TOKEN",
      });
    }

    // Extract the full token after "Bearer "
    const token = authHeader.substring(7);
    //console.log("Token length:", token.length);
    //console.log("Token start:", token.substring(0, 20) + "...");
    //console.log("Token end:", "..." + token.substring(token.length - 20));
    //console.log("Token parts:", token.split(".").length); // should be 3

    if (!token) {
      return res.status(401).json({
        message: "No token provided",
        code: "NO_TOKEN",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is undefined");
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Decoded token:", decoded);

    if (!decoded || !decoded.sub) {
      return res.status(401).json({
        message: "Invalid token payload",
        code: "INVALID_TOKEN",
      });
    }

    // Attach user info to the request object
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Token verification error:", err);
    return res.status(401).json({
      message: err.message || "Invalid or expired token",
      code: "INVALID_TOKEN",
    });
  }
};
