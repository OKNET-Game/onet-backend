import { Router } from "express";
import * as ctrl from "../controller/users-controller.js";
import { requireAuth } from "../../../middlewares/auth.js"; // sesuaikan path & export (default/named)
import { uploadSingleImage } from "../../../middlewares/upload.js";

const router = Router();

// Cek ketersediaan nickname (bisa dipanggil publik atau dengan auth)
router.get("/check-nickname", ctrl.checkNickname);

// Endpoint profil milik user yang sedang login
router.patch("/me", requireAuth, ctrl.updateMe);
router.post("/me/avatar", requireAuth, uploadSingleImage, ctrl.uploadAvatar);
router.delete("/me", requireAuth, ctrl.deleteMe);

export default router;