import jwt from "jsonwebtoken";

export const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "missing_token" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({ error: "missing_token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_KEY);
    req.user = {
      id: decoded.sub,
      google_id: decoded.google_id,
    };
    req.accessToken = token;
    return next();
  } catch {
    return res.status(401).json({ error: "invalid_or_expired_token" });
  }
};
