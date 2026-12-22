import * as usersRepo from "../repositories/users-repository.js";
import { validateNickname } from "../filters/users-filter.js";

// GET /users/check-nickname?nickname=Adit
export const checkNickname = async (req, res, next) => {
  try {
    const raw = req.query.nickname;
    const validation = validateNickname(raw);

    if (!validation.valid) {
      return res.status(400).json({
        available: false,
        error: validation.error,
      });
    }

    const available = await usersRepo.isNicknameAvailable(
      validation.value,
      req.user?.id ?? null
    );

    if (!available) {
      return res.json({
        available: false,
        error: "nickname_taken",
      });
    }

    return res.json({ available: true });
  } catch (err) {
    return next(err);
  }
};

// PATCH /users/me
export const updateMe = async (req, res, next) => {
  try {
    const { nickname, avatar_url } = req.body;
    let cleanNickname = undefined;

    if (nickname !== undefined) {
      const validation = validateNickname(nickname);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const available = await usersRepo.isNicknameAvailable(
        validation.value,
        req.user.id
      );
      if (!available) {
        return res.status(409).json({ error: "nickname_taken" });
      }

      cleanNickname = validation.value;
    }

    const updated = await usersRepo.updateUserProfile(req.user.id, {
      nickname: cleanNickname,
      avatar_url,
    });

    if (!updated) {
      return res.status(404).json({ error: "user_not_found" });
    }

    return res.json({
      user: {
        id: updated.id,
        nickname: updated.nickname,
        avatar_url: updated.avatar_url,
        updated_at: updated.updated_at,
      },
    });
  } catch (err) {
    return next(err);
  }
};

// DELETE /users/me
export const deleteMe = async (req, res, next) => {
  try {
    const deleted = await usersRepo.deleteUserById(req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: "user_not_found" });
    }
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
};