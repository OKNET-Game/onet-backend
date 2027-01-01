import { pool } from "../../../config/db.js";

/**
 * Mengambil Top N leaderboard + peringkat user dalam 1 kali query (CTE)
 * agar tidak melakukan 2x scan & 2x round-trip ke database.
 */
export const getGlobalLeaderboardWithUser = async (userId, limit = 100) => {
  const { rows } = await pool.query(
    `WITH ranked AS (
       SELECT
         u.id AS user_id,
         u.nickname,
         u.avatar_url,
         COALESCE(SUM(lp.best_score), 0)::INT AS total_score,
         COALESCE(MAX(lp.level), 0)::INT AS highest_level,
         RANK() OVER (ORDER BY COALESCE(SUM(lp.best_score), 0) DESC)::INT AS rank,
         ROW_NUMBER() OVER (ORDER BY COALESCE(SUM(lp.best_score), 0) DESC, u.id ASC) AS rn
       FROM public.users u
       LEFT JOIN public.level_progress lp ON lp.user_id = u.id
       GROUP BY u.id, u.nickname, u.avatar_url
     )
     SELECT rank, user_id, nickname, avatar_url, total_score, highest_level, rn
     FROM ranked
     WHERE rn <= $2 OR user_id = $1
     ORDER BY rn ASC`,
    [userId, limit],
  );

  const leaderboard = [];
  let myRank = null;
  let isInTop100 = false;

  for (const row of rows) {
    const entry = {
      rank: row.rank,
      user_id: row.user_id,
      nickname: row.nickname,
      avatar_url: row.avatar_url,
      total_score: row.total_score,
      highest_level: row.highest_level,
    };
    if (Number(row.rn) <= limit) {
      leaderboard.push(entry);
      if (row.user_id === userId) isInTop100 = true;
    }
    if (row.user_id === userId) {
      myRank = entry;
    }
  }

  return { leaderboard, myRank, isInTop100 };
};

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
