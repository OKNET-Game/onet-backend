import { pool } from "../../../config/db.js";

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

export const isNicknameAvailable = async (nickname, excludeUserId = null) => {
  const query = excludeUserId
    ? `SELECT 1 FROM public.users WHERE LOWER(nickname) = LOWER($1) AND id != $2 LIMIT 1`
    : `SELECT 1 FROM public.users WHERE LOWER(nickname) = LOWER($1) LIMIT 1`;

  const params = excludeUserId ? [nickname, excludeUserId] : [nickname];
  const { rowCount } = await pool.query(query, params);
  return rowCount === 0;
};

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

export const deleteUserById = async (userId) => {
  const { rowCount } = await pool.query(
    `DELETE FROM public.users WHERE id = $1`,
    [userId]
  );
  return rowCount > 0;
};