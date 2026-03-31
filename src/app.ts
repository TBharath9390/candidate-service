import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
// import { errorHandler } from './middlewares/errorHandler';
import { errorHandler } from './middlewares/errorHandler';

import allRoutes from './modules/routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'candidate-service' }));


app.get('/', (_req, res) => res.send('candidate-service is running'));
// /api
app.use('/api', allRoutes);
// app.use('/api/resumes', resumeRoutes);

app.use(errorHandler);

export default app;