// PATH: resume-builder/server/routes/aiRoutes.js
import express from "express";
import protect from "../middlewares/authMiddleware.js";
import multer from "multer";
import { uploadResume } from "../controllers/aiController.js";

// Use memory storage so pdf-parse can read buffer directly
const upload = multer({ storage: multer.memoryStorage() });

const aiRouter = express.Router();

// JSON mode (your current frontend): { title, resumeText }
aiRouter.post("/upload-resume", protect, uploadResume);

// Optional file mode (future-proof):
aiRouter.post("/upload-resume/file", protect, upload.single("file"), uploadResume);

export default aiRouter;
