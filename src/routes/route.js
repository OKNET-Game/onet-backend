import { Router } from "express";
import auth from "../service/auth/routes/auth-routes.js";
import profilesRoutes from "../service/profiles/routes/profiles-route.js";
import leaderboardRoutes from "../service/leaderboard/routes/leaderboard-route.js";

const router = Router();

router.use("/profiles", profilesRoutes);
router.use("/leaderboard", leaderboardRoutes);
router.use("/auth", auth);

export default router;
