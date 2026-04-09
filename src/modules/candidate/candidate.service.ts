import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { uploadToS3 } from "../../utils/uploadToS3";
import { env } from "../../config/env";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
 
let redisAvailable    = true;
let resumeParseQueue: any = null;
 
const getQueue = () => {
  if (!redisAvailable) return null;
  try {
    if (!resumeParseQueue) {
      const { Queue } = require("bullmq");
      resumeParseQueue = new Queue("resume-parse", {
        connection: {
          host:                 process.env.REDIS_HOST || "localhost",
          port:                 Number(process.env.REDIS_PORT) || 6379,
          lazyConnect:          true,
          enableReadyCheck:     false,
          maxRetriesPerRequest: 0,
          retryStrategy:        () => null,
        },
      });
      resumeParseQueue.on("error", () => {
        redisAvailable    = false;
        resumeParseQueue  = null;
      });
    }
    return resumeParseQueue;
  } catch {
    redisAvailable = false;
    return null;
  }
};
 

const s3Client = new S3Client({
  region: env.AWS_REGION,
  credentials: {
    accessKeyId:     env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
});
 
const findOrCreateCandidate = async (params: {
  email?:          string;
  phone?:          string;
  firstName?:      string;
  lastName?:       string;
  currentTitle?:   string;
  currentCompany?: string;
  linkedinUrl?:    string;
  recruiterId:     string;

  existingCandidate?: any;
}) => {
  const {
    email, phone, firstName, lastName,
    currentTitle, currentCompany, linkedinUrl,
    recruiterId, existingCandidate,
  } = params;
 
  if (existingCandidate) {
    console.log("⚡ Duplicate file — reusing existing candidate:", existingCandidate.id);
    return { candidate: existingCandidate, isNewCandidate: false };
  }
 
  let candidate: any = null;
  let isNewCandidate = false;
 
  if (email) {
    candidate = await prisma.candidate.findUnique({ where: { email } });
    if (candidate) console.log("✅ Found by email:", candidate.id);
  }
 

  if (!candidate && phone) {
    candidate = await prisma.candidate.findFirst({ where: { phone } });
    if (candidate) console.log("✅ Found by phone:", candidate.id);
  }
 
  if (candidate) {
   
    await prisma.candidate.update({
      where: { id: candidate.id },
      data: {
        phone:          candidate.phone          ?? phone,
        currentTitle:   candidate.currentTitle   ?? currentTitle,
        currentCompany: candidate.currentCompany ?? currentCompany,
        linkedinUrl:    candidate.linkedinUrl    ?? linkedinUrl,
      },
    });
    console.log("✅ Existing candidate updated (null fields only)");
  } else {
   
    const fallbackEmail = email ?? `unknown_${Date.now()}@talentos.internal`;
    candidate = await prisma.candidate.create({
      data: {
        firstName:   firstName ?? "Unknown",
        lastName:    lastName  ?? "Unknown",
        email:       fallbackEmail,
        ...(phone          && { phone }),
        ...(currentTitle   && { currentTitle }),
        ...(currentCompany && { currentCompany }),
        ...(linkedinUrl    && { linkedinUrl }),
        source:      "PORTAL" as any,
        createdById: recruiterId,
      } as any,
    });
    isNewCandidate = true;
    console.log("✅ New candidate created:", candidate.id);
  }
 
  return { candidate, isNewCandidate };
};
 

const createResumeFileRecord = async (params: {
  candidateId:  string;
  bucket:       string;
  key:          string;
  url:          string;
  fileName:     string;
  mimeType:     string;
  fileSizeKb:   number;
  checksum:     string;
  uploadedById: string;
}) => {
  
  const lastResume = await prisma.resumeFile.findFirst({
    where:   { candidateId: params.candidateId },
    orderBy: { version: "desc" },
  });
  const nextVersion = lastResume ? lastResume.version + 1 : 1;
 
 
  if (lastResume) {
    await prisma.resumeFile.updateMany({
      where: { candidateId: params.candidateId, isActive: true },
      data:  { isActive: false },
    });
    console.log("✅ Previous resume deactivated");
  }
 
  
  const resumeFile = await prisma.resumeFile.create({
    data: {
      ...params,
      version:     nextVersion,
      isActive:    true,
      parseStatus: "PENDING",
    },
  });
 
  console.log("✅ ResumeFile saved:", resumeFile.id);
  return resumeFile;
};
 

const pushToQueue = async (resumeFileId: string, candidateId: string) => {
  try {
    const queue = getQueue();
    if (queue) {
      await queue.add(
        "parse-resume",
        { resumeFileId, candidateId },
        { attempts: 3, backoff: { type: "exponential", delay: 5000 } }
      );
      console.log("✅ Parse job queued:", resumeFileId);
    } else {
      console.warn("⚠️ Redis not available — skipping queue");
    }
  } catch (queueError) {
    
    console.error("⚠️ Queue push failed (non-critical):", queueError);
  }
};
 
interface IngestByFilePayload {
  file:            Express.Multer.File;
  recruiterId:     string;
  requirementId:   string;
  firstName?:      string;
  lastName?:       string;
  email?:          string;
  phone?:          string;
  currentTitle?:   string;
  currentCompany?: string;
  linkedinUrl?:    string;
}
 
interface IngestByBase64Payload {
  reqCode:         string;  // Requirement code
  resumePdf:       string;  // Base64 PDF string
  source:          string;  // NAUKRI, LINKEDIN etc.
  recruiterId?:    string;
  firstName?:      string;
  lastName?:       string;
  email?:          string;
  phone?:          string;
  currentTitle?:   string;
  currentCompany?: string;
  linkedinUrl?:    string;
}
export const ingestByFileService = async (payload: IngestByFilePayload) => {
  const {
    file, recruiterId, requirementId,
    firstName, lastName, email, phone,
    currentTitle, currentCompany, linkedinUrl,
  } = payload;
 
  // STEP 2: MD5 Checksum
  const checksum = crypto.createHash("md5").update(file.buffer).digest("hex");
  console.log("🔐 Checksum:", checksum);
 
  // STEP 3: Duplicate check — include candidate so we can reuse it
  const existingResume = await prisma.resumeFile.findFirst({
    where:   { checksum },
    include: { candidate: true },
  });
  const isDuplicate = !!existingResume;
  console.log("🔍 isDuplicate:", isDuplicate);
 
  // STEP 4: S3 Upload — skip if duplicate
  let s3Key:    string;
  let s3Url:    string;
  let s3Bucket: string;
 
  if (isDuplicate) {
    s3Key    = existingResume!.key;
    s3Url    = existingResume!.url;
    s3Bucket = existingResume!.bucket;
    console.log("⚡ Duplicate — reusing:", s3Url);
  } else {
    console.log("📤 Uploading to S3...");
    const uploaded = await uploadToS3(file);
    s3Key    = uploaded.key;
    s3Url    = uploaded.url;
    s3Bucket = uploaded.bucket;
    console.log("✅ S3 Done:", s3Url);
  }
  const { candidate, isNewCandidate } = await findOrCreateCandidate({
    email, phone, firstName, lastName,
    currentTitle, currentCompany, linkedinUrl,
    recruiterId,
    existingCandidate: isDuplicate ? existingResume!.candidate : undefined,
  });

  const resumeFile = await createResumeFileRecord({
    candidateId:  candidate.id,
    bucket:       s3Bucket,
    key:          s3Key,
    url:          s3Url,
    fileName:     file.originalname,
    mimeType:     file.mimetype,
    fileSizeKb:   Math.round(file.buffer.byteLength / 1024),
    checksum,
    uploadedById: recruiterId,
  });

  await pushToQueue(resumeFile.id, candidate.id);
 
  // STEP 9: Response
  return {
    //candidateId:    candidate.id,
   // resumeFileId:   resumeFile.id,
    isNewCandidate,
    isDuplicate,
    parseStatus:    "PENDING",
  };
};
export const ingestByBase64Service = async (payload: IngestByBase64Payload) => {
  const {
    reqCode, resumePdf, source,
    recruiterId = "system",
    firstName, lastName, email, phone,
    currentTitle, currentCompany, linkedinUrl,
  } = payload;
 
  const buffer   = Buffer.from(resumePdf, "base64");
  const checksum = crypto.createHash("md5").update(buffer).digest("hex");
  console.log("🔐 Checksum:", checksum);
  console.log("📦 Buffer size:", buffer.length, "bytes");
 
  
  const existingResume = await prisma.resumeFile.findFirst({
    where:   { checksum },
    include: { candidate: true },
  });
  const isDuplicate = !!existingResume;
  console.log("🔍 isDuplicate:", isDuplicate);
 
  // STEP 4: S3 Upload — skip if duplicate
  let s3Key:    string;
  let s3Url:    string;
  let s3Bucket: string;
 
  if (isDuplicate) {
    s3Key    = existingResume!.key;
    s3Url    = existingResume!.url;
    s3Bucket = existingResume!.bucket;
    console.log("⚡ Duplicate — reusing:", s3Url);
  } else {
    console.log("📤 Uploading Base64 to S3...");
    const safeKey = `resumes/incoming/${reqCode}-${Date.now()}.pdf`;
 
    await s3Client.send(new PutObjectCommand({
      Bucket:      env.AWS_BUCKET,
      Key:         safeKey,
      Body:        buffer,
      ContentType: "application/pdf",
    }));
 
    s3Key    = safeKey;
    s3Url    = `https://${env.AWS_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${safeKey}`;
    s3Bucket = env.AWS_BUCKET;
    console.log("✅ S3 Done:", s3Url);
  }
 
  const { candidate, isNewCandidate } = await findOrCreateCandidate({
    email, phone, firstName, lastName,
    currentTitle, currentCompany, linkedinUrl,
    recruiterId,
    existingCandidate: isDuplicate ? existingResume!.candidate : undefined,
  });
 
  const resumeFile = await createResumeFileRecord({
    candidateId:  candidate.id,
    bucket:       s3Bucket,
    key:          s3Key,
    url:          s3Url,
    fileName:     `${reqCode}.pdf`,
    mimeType:     "application/pdf",
    fileSizeKb:   Math.round(buffer.byteLength / 1024),
    checksum,
    uploadedById: recruiterId,
  });
 
 
  await pushToQueue(resumeFile.id, candidate.id);
 

  return {
   // candidateId:    candidate.id,
    //resumeFileId:   resumeFile.id,
    isNewCandidate,
    isDuplicate,
    parseStatus:    "PENDING",
  };
};