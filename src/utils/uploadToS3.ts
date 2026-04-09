import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { env } from "../config/env";

const s3 = new S3Client({
  region: env.AWS_REGION,
  credentials: {
    accessKeyId: env.AWS_ACCESS_KEY_ID,
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
  },
});

export const uploadToS3 = async (file: Express.Multer.File) => {
  const safeFileName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileKey = `resumes/incoming/${Date.now()}-${safeFileName}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: env.AWS_BUCKET,
      Key: fileKey,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
  );

  const url = `https://${env.AWS_BUCKET}.s3.${env.AWS_REGION}.amazonaws.com/${fileKey}`;
  console.log("✅ S3 Upload Success:", url);

  // ✅ url, key, bucket అన్నీ return చేస్తున్నాం
  return { url, key: fileKey, bucket: env.AWS_BUCKET };
};