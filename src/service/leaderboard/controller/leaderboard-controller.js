import * as repo from "../repositories/leaderboard-repository.js";
import * as profiles from "../../profiles/repositories/profiles-repository.js";

const buildMe = async (userId) => {
  const [mine, profile] = await Promise.all([
    repo.getMine(userId),
    profiles.findById(userId),
  ]);
  if (!mine)
    return {
      rank: null,
      nickname: profile?.nickname ?? null,
      score: 0,
      highest_level: null,
    };
  const above = await repo.countAbove(mine.total_score);
  return {
    rank: above + 1,
    nickname: profile?.nickname ?? null,
    score: mine.total_score,
    highest_level: mine.highest_level,
  };
};

export const list = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 100);
    const rows = await repo.getTop(limit);

    let rank = 0;
    let prev = null;
    const items = rows.map((r, i) => {
      if (r.total_score !== prev) {
        rank = i + 1;
        prev = r.total_score;
      } // skor sama = rank sama
      return {
        rank,
        nickname: r.profiles?.nickname ?? "-",
        score: r.total_score,
        is_me: r.user_id === req.user.id,
      };
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    res.json(await buildMe(req.user.id));
  } catch (err) {
    next(err);
  }
};

export const submit = async (req, res, next) => {
  try {
    await repo.submitBest(req.user.id, req.body);
    res.json(await buildMe(req.user.id));
  } catch (err) {
    if (err.code === "23503") console.log(err);
    return res.status(409).json({ error: "profile_required" });
    next(err);
  }
};
