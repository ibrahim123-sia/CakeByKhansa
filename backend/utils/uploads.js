// Image uploads: Cloudinary when it's configured, otherwise the local
// `uploads/` folder served by Express (fine for development and a single VPS).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const HttpError = require("./httpError");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" };

const useCloudinary = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => (TYPES[file.mimetype] ? cb(null, true) : cb(new HttpError(400, "Please upload a JPG, PNG, WEBP or HEIC image"))),
});

// Checks the file really starts like an image, not just that it claims to be one.
function looksLikeImage(buffer) {
  const hex = buffer.subarray(0, 12).toString("hex");
  return hex.startsWith("ffd8ff") || hex.startsWith("89504e47") || (hex.startsWith("52494646") && buffer.subarray(8, 12).toString() === "WEBP") || buffer.subarray(4, 12).toString().startsWith("ftyp");
}

async function saveImage(file, folder = "misc") {
  if (!file) throw new HttpError(400, "No image received");
  if (!looksLikeImage(file.buffer)) throw new HttpError(400, "That file doesn't look like an image");

  if (useCloudinary()) {
    const cloudinary = require("cloudinary").v2;
    const streamifier = require("streamifier");
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder: `cake-by-khansa/${folder}`, resource_type: "image" }, (err, res) => (err ? reject(err) : resolve(res)));
      streamifier.createReadStream(file.buffer).pipe(stream);
    });
    return result.secure_url;
  }

  const dir = path.join(UPLOAD_DIR, folder);
  await fs.promises.mkdir(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.${TYPES[file.mimetype]}`;
  await fs.promises.writeFile(path.join(dir, name), file.buffer);
  return `/uploads/${folder}/${name}`;
}

module.exports = { imageUpload, saveImage, UPLOAD_DIR };
