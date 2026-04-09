import { Request, Response, NextFunction } from "express";
import { ingestByFileService, ingestByBase64Service } from "./candidate.service";


export const createCandidate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    res.send("candidate");
  } catch (error) {
    next(error);
  }
};
export const ingestCandidate = async (req: Request, res: Response) => {
  try {

    const isBase64Request = !!req.body.resumePdf;
    const isFileRequest   = !!req.file;

    console.log("📥 Format:", isBase64Request ? "BASE64 JSON" : "MULTIPART FILE");

    if (isBase64Request) {
      const {
        reqCode, resumePdf, source,
        recruiterId, firstName, lastName,
        email, phone, currentTitle, currentCompany, linkedinUrl,
      } = req.body;

      // Validation
      if (!reqCode) {
        return res.status(400).json({
          error:   "VALIDATION_FAILED",
          message: "reqCode is required",
        });
      }

      if (!resumePdf) {
        return res.status(400).json({
          error:   "VALIDATION_FAILED",
          message: "resumePdf is required",
        });
      }

      console.log("📋 reqCode:", reqCode);
      console.log("🌐 source:", source || "NAUKRI");
      console.log("📄 Base64 length:", resumePdf.length, "chars");

      const result = await ingestByBase64Service({
        reqCode,
        resumePdf,
        source:      source      || "NAUKRI",
        recruiterId: recruiterId || "system",
        firstName, lastName, email, phone,
        currentTitle, currentCompany, linkedinUrl,
      });

      return res.status(201).json(result);
    }

    if (isFileRequest) {
      const file = req.file!;
      const {
        recruiterId, requirementId,
        firstName, lastName, email, phone,
        currentTitle, currentCompany, linkedinUrl,
      } = req.body;

      // Validation
      if (!recruiterId || !requirementId) {
        return res.status(400).json({
          error:   "VALIDATION_FAILED",
          message: "recruiterId and requirementId are required",
        });
      }

      // File type check
      const allowedTypes = [
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      if (!allowedTypes.includes(file.mimetype)) {
        return res.status(400).json({
          error:   "VALIDATION_FAILED",
          message: "Only PDF, DOC, and DOCX files are accepted",
        });
      }

      console.log("📄 File:", file.originalname, file.size, "bytes");
      console.log("👤 Recruiter:", recruiterId);
      console.log("📋 Requirement:", requirementId);

      const result = await ingestByFileService({
        file, recruiterId, requirementId,
        firstName, lastName, email, phone,
        currentTitle, currentCompany, linkedinUrl,
      });

      return res.status(201).json(result);
    }
    return res.status(400).json({
      error:   "VALIDATION_FAILED",
      message: "Either file (multipart) or resumePdf (base64) is required",
    });

  } catch (error) {
    console.error("🔴 ingestCandidate error:", error);
    return res.status(500).json({
      error:   "INTERNAL_ERROR",
      message: "Internal error. Please try again.",
      details: String(error),
    });
  }
};