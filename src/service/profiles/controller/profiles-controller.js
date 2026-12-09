import * as repo from "../repositories/profiles-repository.js";

const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;

export const getMe = async (req, res, next) => {
  try {
    const profile = await repo.findById(req.user.id);
    if (!profile) return res.status(404).json({ error: "profile_not_found" });
    res.json({ profile });
  } catch (err) {
    next(err);
  }
};

export const putMe = async (req, res, next) => {
  try {
    const profile = await repo.upsert(req.user.id, req.body);
    res.json({ profile });
  } catch (err) {
    if (err.code === "23505")
      return res.status(409).json({ error: "nickname_taken" });
    next(err);
  }
};

export const nicknameAvailable = async (req, res, next) => {
  const name = String(req.query.name || "");
  if (!NICK_RE.test(name))
    return res.json({ available: false, reason: "invalid_format" });
  try {
    const taken = await repo.isNicknameTaken(name, req.user.id);
    res.json({ available: !taken });
  } catch (err) {
    next(err);
  }
};

export const deleteMe = async (req, res, next) => {
  try {
    await repo.deleteUser(req.user.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};
