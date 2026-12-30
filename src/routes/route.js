import { Router } from "express";
import auth from "../service/auth/routes/auth-routes.js";
import leaderboardRoutes from "../service/leaderboard/routes/leaderboard-route.js";
import progressRoutes from "../service/progress/routes/progress-route.js"
import userRoutes from "../service/users/routes/users-route.js"

const router = Router();

router.use("/leaderboard", leaderboardRoutes);
router.use("/auth", auth);
router.use("/progress", progressRoutes);
router.use("/users", userRoutes);

export default router;
