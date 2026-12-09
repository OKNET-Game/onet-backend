import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as ctrl from "../controller/auth-controller.js";
import {
  verifySchema,
  refreshSchema,
  registerSchema,
  loginSchema,
  forgotSchema,
  validate,
} from "../validator/auth-schema.js";
import requireAuth from "../../../middlewares/auth.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
});

router.post("/verify", validate(verifySchema), ctrl.verify);
router.post("/register", authLimiter, validate(registerSchema), ctrl.register);
router.post("/login", authLimiter, validate(loginSchema), ctrl.login);
router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotSchema),
  ctrl.forgotPassword,
);
router.post("/refresh", validate(refreshSchema), ctrl.refresh);
router.post("/logout", requireAuth, ctrl.logout);

export default router;
