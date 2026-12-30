import { Router } from "express";
import * as ctrl from "../controller/progress-controller.js";
import { requireAuth } from "../../../middlewares/auth.js"; // sesuaikan path & export (default/named)

const router = Router();

// Semua endpoint progress wajib memakai Bearer JWT yang valid
router.use(requireAuth);

router.get("/me", ctrl.getMyProgress);
router.post("/submit", ctrl.submitScore);
router.post("/merge", ctrl.mergeProgress);

export default router;
