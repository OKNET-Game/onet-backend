import { pool } from "../../../config/db.js";

export const getTop = async (limit) => {
  const { rows } = await pool.query(
    `SELECT l.user_id, l.total_score, l.highest_level, u.nickname
     FROM public.leaderboard l
     LEFT JOIN public.users u ON u.id = l.user_id
     ORDER BY l.total_score DESC, l.updated_at ASC
     LIMIT $1`,
    [limit]
  );
  return rows;
};

export const getMine = async (userId) => {
  const { rows } = await pool.query(
    `SELECT total_score, highest_level
     FROM public.leaderboard
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );
  return rows[0] ?? null;
};

export const countAbove = async (score) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count
     FROM public.leaderboard
     WHERE total_score > $1`,
    [score]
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
    [userId, total_score, highest_level]
  );
};
