import { pool } from "../../../config/db.js";

/**
 * Mencari user berdasarkan google_id (dipakai saat verifikasi Google ID Token)
 */
export const findUserByGoogleId = async (googleId) => {
  const { rows } = await pool.query(
    `SELECT id, google_id, nickname, avatar_url, created_at, updated_at
     FROM public.users
     WHERE google_id = $1
     LIMIT 1`,
    [googleId]
  );
  return rows[0] ?? null;
};

/**
 * Mencari user berdasarkan UUID (dipakai saat refresh token / cek profil)
 */
export const findUserById = async (id) => {
  const { rows } = await pool.query(
    `SELECT id, google_id, nickname, avatar_url, created_at, updated_at
     FROM public.users
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return rows[0] ?? null;
};

/**
 * Membuat user baru di tabel public.users
 */
export const createUser = async ({ google_id, nickname, avatar_url = null }) => {
  const { rows } = await pool.query(
    `INSERT INTO public.users (google_id, nickname, avatar_url)
     VALUES ($1, $2, $3)
     RETURNING id, google_id, nickname, avatar_url, created_at, updated_at`,
    [google_id, nickname, avatar_url]
  );
  return rows[0];
};

/**
 * Mengecek apakah nickname sudah dipakai (case-insensitive)
 * Jika userId diberikan, nickname milik user itu sendiri tetap dianggap tersedia
 */
export const isNicknameAvailable = async (nickname, excludeUserId = null) => {
  const query = excludeUserId
    ? `SELECT 1 FROM public.users WHERE LOWER(nickname) = LOWER($1) AND id != $2 LIMIT 1`
    : `SELECT 1 FROM public.users WHERE LOWER(nickname) = LOWER($1) LIMIT 1`;

  const params = excludeUserId ? [nickname, excludeUserId] : [nickname];
  const { rowCount } = await pool.query(query, params);
  return rowCount === 0;
};

/**
 * Memperbarui nickname dan/atau avatar_url user
 */
export const updateUserProfile = async (userId, { nickname, avatar_url }) => {
  const { rows } = await pool.query(
    `UPDATE public.users
     SET nickname = COALESCE($1, nickname),
         avatar_url = COALESCE($2, avatar_url)
     WHERE id = $3
     RETURNING id, google_id, nickname, avatar_url, created_at, updated_at`,
    [nickname ?? null, avatar_url ?? null, userId]
  );
  return rows[0] ?? null;
};

/**
 * Menghapus user (otomatis cascade ke level_progress & scores)
 */
export const deleteUserById = async (userId) => {
  const { rowCount } = await pool.query(
    `DELETE FROM public.users WHERE id = $1`,
    [userId]
  );
  return rowCount > 0;
};


