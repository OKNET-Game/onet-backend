import { Router } from "express";
import * as ctrl from "../controller/profiles-controller.js";
import { upsertProfileSchema } from "../validator/profiles-validator.js";
import validate from "../../../middlewares/validator.js";
import requireAuth from "../../../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/me", ctrl.getMe);
router.put("/me", validate(upsertProfileSchema), ctrl.putMe);
router.get("/nickname-available", ctrl.nicknameAvailable);
router.delete("/me", ctrl.deleteMe);

export default router;
