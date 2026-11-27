const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "homework");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set([
    ".jpg", ".jpeg", ".png", ".gif", ".webp", ".heic", ".bmp",
    ".pdf", ".doc", ".docx", ".txt", ".rtf",
    ".ppt", ".pptx", ".xls", ".xlsx", ".csv",
    ".zip"
]);

const BLOCKED_EXTENSIONS = new Set([
    ".exe", ".bat", ".cmd", ".sh", ".ps1", ".msi", ".dll", ".js", ".vbs", ".scr"
]);

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : "";
        const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${safeExt}`;
        cb(null, uniqueName);
    }
});

const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
        const err = new Error("Executable or script files are not permitted.");
        err.statusCode = 400;
        return cb(err);
    }
    if (ext && !ALLOWED_EXTENSIONS.has(ext)) {
        const err = new Error(
            "Unsupported file type. Upload an image (JPG, PNG, WEBP), PDF, Office document, TXT, CSV, or ZIP."
        );
        err.statusCode = 400;
        return cb(err);
    }
    cb(null, true);
};

const uploadHomeworkMiddleware = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10 MB
    }
});

const handleHomeworkUpload = (req, res, next) => {
    uploadHomeworkMiddleware.single("file")(req, res, (err) => {
        if (!err) return next();

        if (err instanceof multer.MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    message: "File is too large. Maximum allowed size is 10 MB."
                });
            }
            return res.status(400).json({ message: err.message });
        }

        return res.status(err.statusCode || 400).json({
            message: err.message || "File upload failed."
        });
    });
};

module.exports = {
    UPLOAD_DIR,
    handleHomeworkUpload
};
