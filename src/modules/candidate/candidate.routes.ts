import { Router } from "express";
import { createCandidate, ingestCandidate } from "./candidate.controller";
import { validate } from "../../middlewares/validator";
import { createCandidateValidator } from "./candidate.validator";
import { uploadSingle } from "../../middlewares/upload.middleware";
import { authenticateUser } from "../../middlewares/auth";

const router = Router();

// POST /api/candidates — Manual create
router.post(
  "/",
  authenticateUser,
  validate.body(createCandidateValidator),
  createCandidate
);

router.post(
  "/ingest",
  // authenticateUser, 
  uploadSingle, 
  ingestCandidate
);

export default router;