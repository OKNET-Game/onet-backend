import * as progressService from "../services/progress-service.js";

// GET /api/v1/progress/me
export const getMyProgress = async (req, res, next) => {
  try {
    const result = await progressService.getMyProgress(req.user.id);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
};

// POST /api/v1/progress/submit
export const submitScore = async (req, res, next) => {
  try {
    const result = await progressService.submitLevelScore(req.user.id, req.body);
    return res.status(201).json(result);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
};

// POST /api/v1/progress/merge
export const mergeProgress = async (req, res, next) => {
  try {
    const { levels } = req.body;
    const result = await progressService.mergeLocalProgress(req.user.id, levels);
    return res.json(result);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    return next(err);
  }
};
