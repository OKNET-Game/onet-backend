import { pool } from "../../../config/db.js";
import * as progressRepo from "../repositories/progress-repository.js";

/**
 * Validasi dasar anti-cheat ringan sesuai aturan PRD OKnet v2.3:
 * - Level 1–10, waktu 0–360 detik
 * - Skor maksimal: 64 pasangan (level 1-7: 63 biasa*20 + 1 palu*40 = 1300;
 *   level 8-10: 62 biasa*20 + 2 palu*40 = 1320)
 */
const isValidScorePayload = ({ level, score, hammerMatched, timeRemaining }) => {
  if (level < 1 || level > 10) return false;
  if (timeRemaining < 0 || timeRemaining > 360) return false;

  const maxHammer = level >= 8 ? 2 : 1;
  if (hammerMatched < 0 || hammerMatched > maxHammer) return false;

  const maxScore = level >= 8 ? 1320 : 1300;
  if (score < 0 || score > maxScore) return false;

  return true;
};

/**
 * Submit hasil permainan 1 level (log ke scores + upsert ke level_progress)
 */
export const submitLevelScore = async (userId, payload) => {
  const {
    level,
    score,
    hammer_matched: hammerMatched = 0,
    time_remaining: timeRemaining = 0,
  } = payload;

  if (!isValidScorePayload({ level, score, hammerMatched, timeRemaining })) {
    const err = new Error("invalid_score_payload");
    err.status = 400;
    throw err;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const scoreLog = await progressRepo.insertScoreLog(
      { userId, level, score, hammerMatched, timeRemaining },
      client
    );

    const updatedProgress = await progressRepo.upsertLevelProgress(
      { userId, level, score, hammerMatched, timeRemaining },
      client
    );

    const summary = await progressRepo.getUserSummary(userId, client);

    await client.query("COMMIT");

    return {
      score_log: scoreLog,
      level_progress: updatedProgress,
      is_new_best: score >= updatedProgress.best_score,
      summary,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Merge progres lokal guest ke cloud (Account Linking - S16)
 * Mengambil nilai skor tertinggi per level tanpa menghapus progres cloud
 */
export const mergeLocalProgress = async (userId, localLevels = []) => {
  if (!Array.isArray(localLevels)) {
    const err = new Error("invalid_levels_format");
    err.status = 400;
    throw err;
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const item of localLevels) {
      const level = Number(item.level);
      const score = Number(item.best_score ?? item.score ?? 0);
      const hammerMatched = Number(item.hammer_matched ?? 0);
      const timeRemaining = Number(item.time_remaining ?? 0);

      if (!isValidScorePayload({ level, score, hammerMatched, timeRemaining })) {
        continue; // lewati entri yang tidak valid agar proses merge tetap jalan
      }

      await progressRepo.upsertLevelProgress(
        { userId, level, score, hammerMatched, timeRemaining },
        client
      );
    }

    const levels = await progressRepo.findProgressByUserId(userId, client);
    const summary = await progressRepo.getUserSummary(userId, client);

    await client.query("COMMIT");

    return {
      summary,
      levels,
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

/**
 * Mengambil seluruh progres & ringkasan akun user saat ini
 */
export const getMyProgress = async (userId) => {
  const [levels, summary] = await Promise.all([
    progressRepo.findProgressByUserId(userId),
    progressRepo.getUserSummary(userId),
  ]);

  return { summary, levels };
};
