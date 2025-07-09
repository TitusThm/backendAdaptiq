import { Storage } from "@google-cloud/storage";
import path from "path";
import { v4 as uuidv4 } from "uuid";

// ---- Google Cloud Storage Initialization ----
let storage = null;

try {
  const projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;

  if (process.env.GOOGLE_CLOUD_CREDENTIALS) {
    console.log("Using Service Account Credentials");
    storage = new Storage({
      projectId,
      credentials: JSON.parse(process.env.GOOGLE_CLOUD_CREDENTIALS),
    });
  } else {
    console.log("Using Application Default Credentials");
    storage = new Storage({ projectId }); // Uses Application Default Credentials
  }
} catch (error) {
  console.error("❌ Failed to initialize Google Cloud Storage:", error);
  storage = null;
}

const bucketName = process.env.GOOGLE_CLOUD_STORAGE_BUCKET;
const bucket = storage?.bucket(bucketName || "");

console.log("✅ Google Cloud Storage initialized:", !!storage);
console.log("📦 Bucket configured:", !!bucket && !!bucketName);

// ---- Upload Profile Picture ----
export const uploadProfilePicture = async (file, userId) => {
  if (!storage || !bucket || !bucketName) {
    throw {
      message: "Google Cloud Storage is not configured properly",
      code: "STORAGE_CONFIG_ERROR",
    };
  }

  console.log("Saving profile picture to Google Cloud Storage");
  const fileExtension = path.extname(file.originalname);
  const fileName = `profile-pictures/${userId}-${uuidv4()}${fileExtension}`;
  const fileRef = bucket.file(fileName);

  return new Promise((resolve, reject) => {
    const stream = fileRef.createWriteStream({
      metadata: {
        contentType: file.mimetype,
        metadata: {
          uploadedBy: userId,
          uploadedAt: new Date().toISOString(),
        },
      },
      resumable: false,
    });

    stream.on("error", (err) => {
      console.error("❌ Upload error:", err);
      reject({
        message: "Failed to upload file to Google Cloud Storage",
        code: "UPLOAD_ERROR",
      });
    });

    stream.on("finish", async () => {
      // Since bucket is public, no need to make individual files public
      const publicUrl = `https://storage.googleapis.com/${bucketName}/${fileName}`;
      console.log("Public URL:", publicUrl);
      resolve({
        fileName,
        publicUrl,
        size: file.size,
        mimeType: file.mimetype,
      });
    });

    stream.end(file.buffer);
  });
};

// ---- Delete Profile Picture ----
export const deleteProfilePicture = async (fileName) => {
  if (!storage || !bucket) {
    console.warn("⚠️ Google Cloud Storage not configured for deletion");
    return false;
  }

  // Don't try to delete Google profile picture URLs
  if (
    fileName.includes("googleusercontent.com") ||
    fileName.includes("=s96-c") ||
    fileName.includes("ACg8ocI")
  ) {
    console.log("ℹ️ Skipping deletion of Google profile picture URL");
    return true;
  }

  try {
    const file = bucket.file(fileName);
    await file.delete();
    return true;
  } catch (error) {
    console.error("❌ Delete error:", error);
    return false;
  }
};
