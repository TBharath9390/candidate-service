import { authenticateUser } from '@/middlewares/auth';
import { Router } from 'express';
import { createCandidate } from './candidate.controller';
import { validate } from '@/middlewares/validator';
import { createCandidateValidator } from './candidate.validator';

const router = Router();

// POST /api/candidates
router.post('/', authenticateUser, validate.body(createCandidateValidator), createCandidate);

export default router;
