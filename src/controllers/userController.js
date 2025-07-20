import { getUser, deleteUser } from "../services/userService.js";
import {
  uploadProfilePicture,
  deleteProfilePicture,
} from "../services/cloudStorageService.js";
import ProfilePicture from "../models/ProfilePicture.js";
import { setPictureUrl } from "../services/userService.js";
import User from "../models/User.js";

export const getUserController = async (req, res) => {
  console.log("getUserController", req.user.sub);

  const user = await getUser(req.user.sub);
  res.json(user);
};

// upload profile picturs
export const uploadProfilePictureController = async (req, res) => {
  console.log("uploadProfilePictureController", req.file);

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "No file uploaded",
        code: "NO_FILE",
      });
    }

    const userId = req.user.sub; // Get user ID from JWT token

    // Validate file types
    if (!req.file.mimetype.startsWith("image/")) {
      return res.status(400).json({
        message: "Only image files are allowed",
        code: "INVALID_FILE_TYPE",
      });
    }

    // Validate file size (5MB limit)
    if (req.file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        message: "File size should be less than 5MB",
        code: "FILE_TOO_LARGE",
      });
    }

    // Check if user already has a profile picture and delete it
    const existingUser = await getUser(userId);
    if (existingUser?.profilePicture) {
      const existingPicture = await ProfilePicture.findById(
        existingUser.profilePicture
      );
      if (existingPicture && existingPicture.filepath) {
        // Extract filename from filepath for deletion
        const fileName = existingPicture.filepath.split("/").pop();
        await deleteProfilePicture(`profile-pictures/${fileName}`);
      }
    }

    // Upload new file to Google Cloud Storage
    const uploadResult = await uploadProfilePicture(req.file, userId);

    console.log("uploadResult", uploadResult);

    // Update user's profile picture in database
    const result = await setPictureUrl(userId, uploadResult.publicUrl);

    res.status(200).json({
      message: "Profile picture uploaded successfully",
      imageUrl: uploadResult.publicUrl,
      user: result.user,
      profilePicture: result.profilePicture,
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({
      message: error.message || "Failed to upload profile picture",
      code: error.code || "UPLOAD_ERROR",
    });
  }
};

// delete profile picture
export const deleteProfilePictureController = async (req, res) => {
  console.log("deleteProfilePictureController called");

  try {
    const userId = req.user.sub; // Get user ID from JWT token

    // Get current user data
    const existingUser = await getUser(userId);

    if (!existingUser?.profilePicture) {
      return res.status(404).json({
        message: "No profile picture found to delete",
        code: "NO_PROFILE_PICTURE",
      });
    }

    const existingPicture = await ProfilePicture.findById(
      existingUser.profilePicture
    );

    if (!existingPicture) {
      return res.status(404).json({
        message: "Profile picture record not found",
        code: "PICTURE_NOT_FOUND",
      });
    }

    // Don't delete Google profile pictures, only uploaded ones
    if (
      existingPicture.filepath.includes("lh3.googleusercontent.com") ||
      existingPicture.filepath.includes("lh4.googleusercontent.com") ||
      existingPicture.filepath.includes("lh5.googleusercontent.com") ||
      existingPicture.filepath.includes("lh6.googleusercontent.com")
    ) {
      // Just remove the reference from user account for Google pictures
      const result = await setPictureUrl(userId, null);

      return res.status(200).json({
        message: "Google profile picture removed from account",
        user: result.user,
      });
    }

    // For uploaded pictures, delete from storage and database
    if (existingPicture.filepath.includes("storage.googleapis.com")) {
      // Extract filename from filepath for deletion
      const fileName = existingPicture.filepath.split("/").pop();
      await deleteProfilePicture(`profile-pictures/${fileName}`);
    }

    // Remove the profile picture reference from user
    const result = await setPictureUrl(userId, null);

    res.status(200).json({
      message: "Profile picture deleted successfully",
      user: result.user,
    });
  } catch (error) {
    console.error("Delete profile picture error:", error);
    res.status(500).json({
      message: error.message || "Failed to delete profile picture",
      code: error.code || "DELETE_ERROR",
    });
  }
};

// proxy image controller
export const proxyImageController = async (req, res) => {
  try {
    const { url } = req.query;

    console.log("Requested URL to proxy:", url);

    // Get bucket name from environment
    const bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET;
    console.log("Expected bucket name:", bucketName);

    if (!bucketName) {
      console.error(
        "GOOGLE_CLOUD_STORAGE_BUCKET environment variable not set!"
      );
      return res
        .status(500)
        .json({ error: "Server configuration error: bucket name not set" });
    }

    // Validate URL - only allow your GCS bucket
    if (!url) {
      console.log("No URL provided in query parameters");
      return res.status(400).json({ error: "No image URL provided" });
    }

    if (!url.includes(`storage.googleapis.com/${bucketName}`)) {
      console.log("Invalid URL rejected:", url);
      console.log(
        "Expected bucket pattern:",
        `storage.googleapis.com/${bucketName}`
      );
      return res.status(400).json({ error: "Invalid image URL" });
    }

    console.log("URL validation passed. Proxying image:", url);

    // Test if fetch is available
    if (typeof fetch === "undefined") {
      console.error("fetch is not available in this Node.js environment");
      return res
        .status(500)
        .json({ error: "Server error: fetch not available" });
    }

    console.log("Starting fetch request to:", url);

    // Fetch the image from Google Cloud Storage
    const response = await fetch(url);

    console.log("Fetch completed. Response status:", response.status);
    console.log(
      "Response headers:",
      Object.fromEntries(response.headers.entries())
    );

    if (!response.ok) {
      console.error(
        "Image fetch failed:",
        response.status,
        response.statusText
      );
      return res.status(404).json({
        error: "Image not found",
        details: `${response.status} ${response.statusText}`,
      });
    }

    console.log("Image fetched successfully, processing response");

    // Get content type from response
    const contentType = response.headers.get("content-type") || "image/png";
    console.log("Content type:", contentType);

    // Set proper headers to avoid CORS and enable caching
    res.set({
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000", // Cache for 1 year
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD",
      "Access-Control-Allow-Headers": "Content-Type",
    });

    console.log("Headers set, converting to buffer...");

    // Convert response to buffer and send
    const buffer = await response.arrayBuffer();
    console.log("Buffer created, size:", buffer.byteLength, "bytes");

    const nodeBuffer = Buffer.from(buffer);
    console.log("Node buffer created, sending response...");

    // return byte string of image
    res.send(nodeBuffer);
    console.log("Response sent successfully");
  } catch (error) {
    console.error("=== IMAGE PROXY ERROR ===");
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);
    console.error("Error type:", error.constructor.name);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Failed to proxy image",
        details: error.message,
        type: error.constructor.name,
      });
    } else {
      console.error("Headers already sent, cannot send error response");
    }
  }
};

// controller to delete user frrom db
export const deleteUserController = async (req, res) => {
  console.log("deleteUserController called");

  try {
    const userId = req.user.sub;

    await deleteUser(userId);

    res.status(200).json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("deleteUserController error:", error);
    res.status(500).json({
      message: error.message || "Failed to delete user",
      code: error.code || "DELETE_ERROR",
    });
  }
};

// update privacy Controller
export const updatePrivacyController = async (req, res) => {
  console.log("updatePrivacyController called");

  try {
    const userId = req.user.sub;
    const { privacy } = req.body;

    if (typeof privacy !== "boolean") {
      return res.status(400).json({
        message: "Privacy value must be a boolean",
        code: "INVALID_PRIVACY_VALUE",
      });
    }

    // Update user's privacy setting
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { privacy: privacy },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found",
        code: "USER_NOT_FOUND",
      });
    }

    res.status(200).json({
      message: "Privacy setting updated successfully",
      privacy: updatedUser.privacy,
    });
  } catch (error) {
    console.error("updatePrivacyController error:", error);
    res.status(500).json({
      message: error.message || "Failed to update privacy setting",
      code: error.code || "PRIVACY_UPDATE_ERROR",
    });
  }
};

// update notificiation setting for automatic reminders
export const updateNotificationsController = async (req, res) => {
  console.log("updateNotificationsController called");

  try {
    const userId = req.user.sub;
    const { notifications } = req.body;

    if (typeof notifications !== "boolean") {
      return res.status(400).json({
        message: "Notifications value must be a boolean",
        code: "INVALID_NOTIFICATIONS_VALUE",
      });
    }

    // Update user's notification settings
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { notifications: notifications },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({
        message: "User not found",
        code: "USER_NOT_FOUND",
      });
    }

    res.status(200).json({
      message: "Notifications updated successfully",
      notifications: updatedUser.notifications,
    });
  } catch (error) {
    console.error("updateNotificationsController error:", error);
    res.status(500).json({
      message: error.message || "Failed to update notifications",
      code: error.code || "NOTIFICATIONS_UPDATE_ERROR",
    });
  }
};
