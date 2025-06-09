import express from "express";
import multer from "multer";
import {
  getUserController,
  proxyImageController,
  uploadProfilePictureController,
  deleteProfilePictureController,
} from "../controllers/userController.js";
import { verifyToken } from "../middleware/verifyToken.js";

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

// Image proxy endpoint - public route since img src can't send auth headers, but URL is validated in controller
router.get("/proxy-image", proxyImageController);

router.get("/me", verifyToken, getUserController);

// Alternative simpler approach - redirect to public URL
router.get("/image/:fileName", verifyToken, (req, res) => {
  try {
    console.log("Image redirect");
    const { fileName } = req.params;

    // Validate fileName to prevent path traversal
    if (
      !fileName ||
      fileName.includes("..") ||
      !fileName.startsWith("profile-pictures/")
    ) {
      return res.status(400).json({ error: "Invalid file name" });
    }

    const bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET;
    const publicUrl = `https://storage.googleapis.com/${bucketName}/${fileName}`;

    // Redirect to the public URL
    res.redirect(publicUrl);
  } catch (error) {
    console.error("Image redirect error:", error);
    res.status(500).json({ error: "Failed to access image" });
  }
});

export default router;
