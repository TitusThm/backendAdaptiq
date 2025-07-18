import express from "express";
import multer from "multer";
import {
  getUserController,
  proxyImageController,
  uploadProfilePictureController,
  deleteProfilePictureController,
  deleteUserController,
  updatePrivacyController,
  updateNotificationsController,
} from "../controllers/userController.js";
import { verifyToken } from "../middleware/verifyToken.js";
import { verifyPremium } from "../middleware/verifyPremium.js";

const router = express.Router();

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"), false);
    }
  },
});

router.get("/", verifyToken, getUserController);

router.post(
  "/upload-profile-picture",
  verifyToken,
  upload.single("profilePicture"),
  uploadProfilePictureController
);

// Delete profile picture endpoint
router.delete("/profile-picture", verifyToken, deleteProfilePictureController);

// Update privacy setting endpoint
router.put("/privacy", verifyToken, updatePrivacyController);
router.put("/notifications", verifyToken, verifyPremium, updateNotificationsController);

// Delete user endpoint
router.delete("/delete", verifyToken, deleteUserController);

// Image proxy endpoint - public route since img src can't send auth headers, but URL is validated in controller
router.get("/proxy-image", proxyImageController);

router.get("/me", verifyToken, getUserController);

export default router;
