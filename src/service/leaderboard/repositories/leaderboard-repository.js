import { pool } from "../../../config/db.js";

export const getTopLeaderboard = async (limit = 100) => {
  const { rows } = await pool.query(
    `SELECT
       rank::INT,
       user_id,
       nickname,
       avatar_url,
       total_score::INT,
       highest_level::INT
     FROM public.leaderboard_global
     ORDER BY rank ASC
     LIMIT $1`,
    [limit],
  );
  return rows;
};

/**
 * Mengambil peringkat user tertentu (dipakai untuk pinned user rank)
 */
export const getUserRank = async (userId) => {
  const { rows } = await pool.query(
    `SELECT
       rank::INT,
       user_id,
       nickname,
       avatar_url,
       total_score::INT,
       highest_level::INT
     FROM public.leaderboard_global
     WHERE user_id = $1
     LIMIT 1`,
    [userId],
  );
  return rows[0] ?? null;
};

export const getMine = async (userId) => {
  const { rows } = await pool.query(
    `SELECT total_score, highest_level
     FROM public.leaderboard
     WHERE user_id = $1
     LIMIT 1`,
    [userId],
  );
  return rows[0] ?? null;
};

export const countAbove = async (score) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM public.leaderboard
     WHERE total_score > $1`,
    [score],
  );
  return Number(rows[0]?.count ?? 0);
};

// Skor dan level hanya boleh naik (aturan merge: ambil yang tertinggi)
export const submitBest = async (userId, { total_score, highest_level }) => {
  await pool.query(
    `INSERT INTO public.leaderboard (user_id, total_score, highest_level)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE
     SET total_score = GREATEST(public.leaderboard.total_score, EXCLUDED.total_score),
         highest_level = GREATEST(public.leaderboard.highest_level, EXCLUDED.highest_level),
         updated_at = NOW()`,
    [userId, total_score, highest_level],
  );
};
