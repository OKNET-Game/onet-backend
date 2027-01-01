import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import * as repo from "../repositories/auth-repository.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateTokens = (user) => {
  const access_token = jwt.sign(
    { sub: user.id, google_id: user.google_id },
    process.env.ACCESS_TOKEN_KEY,
    { expiresIn: "1h" }
  );

  const refresh_token = jwt.sign(
    { sub: user.id },
    process.env.REFRESH_TOKEN_KEY,
    { expiresIn: "30d" }
  );

  return {
    access_token,
    refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
  };
};

// POST /api/v1/auth/google
export const verify = async (req, res) => {
  try {
    const { id_token } = req.body;
    if (!id_token) {
      return res.status(400).json({ error: "id_token_required" });
    }

    // Verifikasi token langsung ke server Google
    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const googleId = payload.sub;
    const avatarUrl = payload.picture ?? null;

    // Cek apakah user sudah ada di tabel public.users
    let user = await repo.findUserByGoogleId(googleId);
    const isNewUser = !user;

    // Jika belum ada, buat user baru (atau arahkan set nickname di client)
    if (!user) {
      const defaultNickname = `Player${googleId.slice(-6)}`;
      user = await repo.createUser({
        google_id: googleId,
        nickname: defaultNickname,
        avatar_url: avatarUrl,
      });
    }

    const session = generateTokens(user);
    return res.json({
      session,
      is_new_user: isNewUser,
      user: {
        id: user.id,
        nickname: user.nickname,
        avatar_url: user.avatar_url,
      },
    });
  } catch (err) {
    console.error("AUTH VERIFY ERROR:", err);
    return res.status(401).json({ error: "invalid_token" });
  }
};

// POST /api/v1/auth/refresh
export const refresh = async (req, res) => {
  try {
    const { refresh_token } = req.body;
    const decoded = jwt.verify(refresh_token, process.env.REFRESH_TOKEN_KEY);

    const user = await repo.findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: "invalid_refresh_token" });
    }

    const session = generateTokens(user);
    return res.json({ session });
  } catch {
    return res.status(401).json({ error: "invalid_refresh_token" });
  }
};

// POST /api/v1/auth/logout
export const logout = async (req, res) => {
  // Jika pakai stateless JWT, client cukup menghapus token lokal
  // (Opsional: hapus refresh token dari DB/Redis jika disimpan)
  return res.status(204).end();
};