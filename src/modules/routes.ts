import { Router } from 'express';
import candidateRoutes from './candidate/candidate.routes';

const router = Router();

// ✅ Connect candidate module
router.use('/candidates', candidateRoutes);

export default router;


