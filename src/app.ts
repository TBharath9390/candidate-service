import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
// import { errorHandler } from './middlewares/errorHandler';
import { errorHandler } from './middlewares/errorHandler';
import cookieParser from 'cookie-parser';
import allRoutes from './modules/routes';
import uploadRouter from './modules/routes';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
// ✅ add this line
app.use(cookieParser());
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'candidate-service' }));


app.get('/', (_req, res) => res.send('candidate-service is running'));
// /api
app.use('/api', allRoutes);
// app.use('/api/resumes', resumeRoutes);

app.use(errorHandler);


//app.use('/api/candidates', uploadRouter);

export default app;