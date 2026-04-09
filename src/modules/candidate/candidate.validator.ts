import { z } from 'zod';


export const createCandidateValidator = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string(),
});


export const ingestCandidateValidator = z.object({
  reqCode: z.string().min(1, "reqCode is required"),
  

  resumePdf: z.string().min(1, "resumePdf is required"),
  

  source: z.enum(["NAUKRI", "LINKEDIN", "INDEED", "MANUAL"])
    .default("NAUKRI"),


  recruiterId: z.string().min(1, "recruiterId is required"),
 
});