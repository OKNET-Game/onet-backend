import { Router } from "express";
import * as ctrl from "../controller/leaderboard-controller.js";
import { submitSchema } from "../validator/leaderboard-validator.js";
import validate from "../../../middlewares/validator.js";
import { requireAuth } from "../../../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", ctrl.list);
router.get("/me", ctrl.me);
router.get("/global", requireAuth, ctrl.getGlobalLeaderboard);
router.put("/me", validate(submitSchema), ctrl.submit);

export default router;
