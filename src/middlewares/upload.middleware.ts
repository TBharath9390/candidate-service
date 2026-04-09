import multer from "multer";

// ✅ Memory storage (good for S3 upload)
const storage = multer.memoryStorage();

// ✅ FIXED MULTER CONFIG
export const uploadSingle = multer({
  storage,

  // 🔥 IMPORTANT: file size limit (10MB)
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },

  // ✅ Optional: allow only PDF/DOC/DOCX
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF/DOC/DOCX files are allowed"));
    }
  },
}).single("file");