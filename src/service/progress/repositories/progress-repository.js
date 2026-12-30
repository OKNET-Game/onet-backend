import { pool } from "../../../config/db.js";

/**
 * Mengambil seluruh progres level milik user
 */
export const findProgressByUserId = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT level, best_score, hammer_matched, time_remaining, updated_at
     FROM public.level_progress
     WHERE user_id = $1
     ORDER BY level ASC`,
    [userId]
  );
  return rows;
};

/**
 * Menyimpan riwayat permainan ke tabel scores
 */
export const insertScoreLog = async (
  { userId, level, score, hammerMatched, timeRemaining },
  db = pool
) => {
  const { rows } = await db.query(
    `INSERT INTO public.scores (user_id, level, score, hammer_matched, time_remaining)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, level, score, hammer_matched, time_remaining, played_at`,
    [userId, level, score, hammerMatched, timeRemaining]
  );
  return rows[0];
};

/**
 * Upsert level_progress: selalu pertahankan best_score tertinggi (GREATEST)
 */
export const upsertLevelProgress = async (
  { userId, level, score, hammerMatched, timeRemaining },
  db = pool
) => {
  const { rows } = await db.query(
    `INSERT INTO public.level_progress (user_id, level, best_score, hammer_matched, time_remaining)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, level)
     DO UPDATE SET
       best_score = GREATEST(public.level_progress.best_score, EXCLUDED.best_score),
       hammer_matched = CASE
         WHEN EXCLUDED.best_score >= public.level_progress.best_score THEN EXCLUDED.hammer_matched
         ELSE public.level_progress.hammer_matched
       END,
       time_remaining = CASE
         WHEN EXCLUDED.best_score >= public.level_progress.best_score THEN EXCLUDED.time_remaining
         ELSE public.level_progress.time_remaining
       END
     RETURNING level, best_score, hammer_matched, time_remaining, updated_at`,
    [userId, level, score, hammerMatched, timeRemaining]
  );
  return rows[0];
};

/**
 * Menghitung ringkasan skor kumulatif & level tertinggi user
 */
export const getUserSummary = async (userId, db = pool) => {
  const { rows } = await db.query(
    `SELECT
       COALESCE(SUM(best_score), 0)::INT AS total_score,
       COALESCE(MAX(level), 0)::INT AS highest_level
     FROM public.level_progress
     WHERE user_id = $1`,
    [userId]
  );
  return rows[0];
};
