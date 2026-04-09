import { z } from 'zod';
import dotenv from 'dotenv'
dotenv.config()    

const envSchema = z.object({
  PORT: z.string().default('4003'),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
  AWS_BUCKET: z.string(),
  AWS_REGION: z.string(),   
  AWS_ACCESS_KEY_ID: z.string(),
  AWS_SECRET_ACCESS_KEY: z.string(),
  REDIS_URL: z.string().optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BASE_URL: z.string().optional(),
});

export const env = envSchema.parse(process.env);