import jwt from "jsonwebtoken";

export const verifyToken = (req, res, next) => {
  console.log('=== Token Verification Start ===');
  console.log('Request path:', req.path);
  console.log('Request method:', req.method);
  console.log('Headers present:', Object.keys(req.headers));
  
  try {
    // Get token from the Authorization header
    const authHeader = req.headers["authorization"];
    console.log('Authorization header:', authHeader ? `${authHeader.substring(0, 20)}...` : 'missing');

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.log('Token validation failed: No token or invalid format');
      return res.status(401).json({
        message: "No token provided or invalid format",
        code: "NO_TOKEN",
      });
    }

    // Extract the full token after "Bearer "
    const token = authHeader.substring(7);
    console.log('Token length:', token.length);
    console.log('Token format check:', {
      parts: token.split(".").length,
      hasValidPrefix: token.length > 0,
      firstChar: token[0]
    });

    if (!token) {
      console.log('Token validation failed: Empty token after Bearer');
      return res.status(401).json({
        message: "No token provided",
        code: "NO_TOKEN",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.log('Token validation failed: Missing JWT_SECRET');
      throw new Error("JWT_SECRET is undefined");
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Token decoded successfully:', {
        sub: decoded.sub,
        exp: new Date(decoded.exp * 1000).toISOString(),
        iat: new Date(decoded.iat * 1000).toISOString()
      });

      if (!decoded || !decoded.sub) {
        console.log('Token validation failed: Invalid payload structure');
        return res.status(401).json({
          message: "Invalid token payload",
          code: "INVALID_TOKEN",
        });
      }

      // Check token expiration
      const now = Math.floor(Date.now() / 1000);
      if (decoded.exp && decoded.exp < now) {
        console.log('Token validation failed: Token expired', {
          expiry: new Date(decoded.exp * 1000).toISOString(),
          now: new Date(now * 1000).toISOString()
        });
        return res.status(401).json({
          message: "Token has expired",
          code: "TOKEN_EXPIRED"
        });
      }

      // Attach user info to the request object
      req.user = decoded;
      console.log('=== Token Verification Success ===');
      next();
    } catch (jwtError) {
      console.log('JWT verification failed:', jwtError.message);
      throw jwtError;
    }
  } catch (err) {
    console.error('=== Token Verification Error ===');
    console.error('Error type:', err.name);
    console.error('Error message:', err.message);
    console.error('Stack trace:', err.stack);
    return res.status(401).json({
      message: err.message || "Invalid or expired token",
      code: "INVALID_TOKEN",
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};
