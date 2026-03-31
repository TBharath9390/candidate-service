import 'dotenv/config';
import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';

const start = async () => {
  try {
    await prisma.$connect();
    console.log('DB connected');

    app.listen(env.PORT, () => {
      console.log(`candidate-service running on :${env.PORT}`, `http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Startup failed', err);
    process.exit(1);
  }
};

start();