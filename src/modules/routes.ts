import { Router } from "express";
import resumeRoutes from "./resume/resume.routes";
import candidateRoutes from "./candidate/candidate.routes";


const router = Router();

// /api/candidates
router.use('/candidates', candidateRoutes);

// /api/resumes
router.use('/resumes', resumeRoutes);


export default router;
