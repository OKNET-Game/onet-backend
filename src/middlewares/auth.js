import { getUserByAccessToken } from "../service/auth/repositories/auth-repository.js";

export default async function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  if (!token) return res.status(401).json({ error: "missing_token" });

  try {
    req.user = await getUserByAccessToken(token);
    req.accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: "invalid_or_expired_token" });
  }
}
