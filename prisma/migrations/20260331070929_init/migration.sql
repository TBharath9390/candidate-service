-- CreateEnum
CREATE TYPE "CandidateSource" AS ENUM ('MANUAL', 'PORTAL', 'REFERRAL', 'LINKEDIN', 'AGENCY', 'WALK_IN', 'OTHER');

-- CreateEnum
CREATE TYPE "ResumeParseStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'DONE', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "DedupConfidence" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "DedupStatus" AS ENUM ('PENDING', 'MERGED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "CandidateFilePurpose" AS ENUM ('COVER_LETTER', 'ID_PROOF', 'EXPERIENCE_LETTER', 'PORTFOLIO', 'OTHER');

-- CreateEnum
CREATE TYPE "CommChannel" AS ENUM ('EMAIL', 'PHONE', 'SMS', 'WHATSAPP', 'IN_APP', 'OTHER');

-- CreateEnum
CREATE TYPE "CommDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "CommStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED', 'BOUNCED');

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "linkedinUrl" TEXT,
    "portfolioUrl" TEXT,
    "currentTitle" TEXT,
    "currentCompany" TEXT,
    "currentLocation" TEXT,
    "preferredLocation" TEXT,
    "totalExpYears" DOUBLE PRECISION,
    "noticePeriodDays" INTEGER,
    "currentSalary" DOUBLE PRECISION,
    "expectedSalary" DOUBLE PRECISION,
    "salaryType" TEXT,
    "source" "CandidateSource" NOT NULL DEFAULT 'MANUAL',
    "sourceNote" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "blockReason" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateTag" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,

    CONSTRAINT "CandidateTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateSkill" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "skill" TEXT NOT NULL,
    "category" TEXT,
    "yearsExp" DOUBLE PRECISION,
    "proficiency" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL DEFAULT 'PARSED',

    CONSTRAINT "CandidateSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeFile" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeKb" INTEGER,
    "checksum" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "parseStatus" "ResumeParseStatus" NOT NULL DEFAULT 'PENDING',
    "parsedAt" TIMESTAMP(3),
    "parseError" TEXT,
    "parsedData" JSONB,
    "esIndexed" BOOLEAN NOT NULL DEFAULT false,
    "esIndexedAt" TIMESTAMP(3),
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumeFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateDedupRecord" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "suspectedDuplicateId" TEXT NOT NULL,
    "confidence" "DedupConfidence" NOT NULL,
    "matchedOn" TEXT[],
    "status" "DedupStatus" NOT NULL DEFAULT 'PENDING',
    "resolvedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateDedupRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateFile" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeKb" INTEGER,
    "purpose" "CandidateFilePurpose" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateCommunication" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "channel" "CommChannel" NOT NULL,
    "direction" "CommDirection" NOT NULL DEFAULT 'OUTBOUND',
    "subject" TEXT,
    "body" TEXT,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "CommStatus" NOT NULL DEFAULT 'SENT',
    "isSystemGenerated" BOOLEAN NOT NULL DEFAULT false,
    "errorMessage" TEXT,
    "sentById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateCommunication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_email_key" ON "Candidate"("email");

-- CreateIndex
CREATE INDEX "Candidate_email_idx" ON "Candidate"("email");

-- CreateIndex
CREATE INDEX "Candidate_isActive_isBlocked_idx" ON "Candidate"("isActive", "isBlocked");

-- CreateIndex
CREATE INDEX "Candidate_source_idx" ON "Candidate"("source");

-- CreateIndex
CREATE INDEX "CandidateTag_tag_idx" ON "CandidateTag"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateTag_candidateId_tag_key" ON "CandidateTag"("candidateId", "tag");

-- CreateIndex
CREATE INDEX "CandidateSkill_skill_idx" ON "CandidateSkill"("skill");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateSkill_candidateId_skill_key" ON "CandidateSkill"("candidateId", "skill");

-- CreateIndex
CREATE INDEX "ResumeFile_candidateId_isActive_idx" ON "ResumeFile"("candidateId", "isActive");

-- CreateIndex
CREATE INDEX "ResumeFile_parseStatus_idx" ON "ResumeFile"("parseStatus");

-- CreateIndex
CREATE INDEX "ResumeFile_checksum_idx" ON "ResumeFile"("checksum");

-- CreateIndex
CREATE INDEX "CandidateDedupRecord_candidateId_status_idx" ON "CandidateDedupRecord"("candidateId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateDedupRecord_candidateId_suspectedDuplicateId_key" ON "CandidateDedupRecord"("candidateId", "suspectedDuplicateId");

-- CreateIndex
CREATE INDEX "CandidateFile_candidateId_purpose_idx" ON "CandidateFile"("candidateId", "purpose");

-- CreateIndex
CREATE INDEX "CandidateCommunication_candidateId_idx" ON "CandidateCommunication"("candidateId");

-- CreateIndex
CREATE INDEX "CandidateCommunication_sentAt_idx" ON "CandidateCommunication"("sentAt");

-- AddForeignKey
ALTER TABLE "CandidateTag" ADD CONSTRAINT "CandidateTag_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateSkill" ADD CONSTRAINT "CandidateSkill_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeFile" ADD CONSTRAINT "ResumeFile_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateDedupRecord" ADD CONSTRAINT "CandidateDedupRecord_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateFile" ADD CONSTRAINT "CandidateFile_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateCommunication" ADD CONSTRAINT "CandidateCommunication_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;
