import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { envVariables } from "@skp/env";
import { randomUUID } from "node:crypto";

const PRESIGNED_UPLOAD_URL_EXPIRES_IN_SECONDS = 5 * 60;

export class FileStorageService {
  private static readonly client = new S3Client({
    region: "auto",
    endpoint: `https://${envVariables.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: envVariables.R2_ACCESS_KEY_ID,
      secretAccessKey: envVariables.R2_SECRET_ACCESS_KEY,
    },
  });

  static async createPresignedUploadUrl({
    contentLength,
    contentType,
    directory,
    fileName,
  }: {
    contentLength: number;
    contentType: string;
    directory: string;
    fileName: string;
  }) {
    const objectKey = this.createObjectKey({ directory, fileName });
    const presignedUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: envVariables.R2_BUCKET_NAME,
        Key: objectKey,
        ContentLength: contentLength,
        ContentType: contentType,
      }),
      { expiresIn: PRESIGNED_UPLOAD_URL_EXPIRES_IN_SECONDS },
    );

    return {
      objectKey,
      presignedUrl,
      publicFileUrl: `${envVariables.R2_PUBLIC_BASE_URL}/${objectKey}`,
    };
  }

  static getPublicFileUrl(objectKey: string) {
    return `${envVariables.R2_PUBLIC_BASE_URL}/${objectKey}`;
  }

  static async deleteObject(objectKey: string) {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: envVariables.R2_BUCKET_NAME,
        Key: objectKey,
      }),
    );
  }

  private static createObjectKey({ directory, fileName }: { directory: string; fileName: string }) {
    return `images/${directory}/${randomUUID()}-${this.sanitizeFileName(fileName)}`;
  }

  private static sanitizeFileName(fileName: string) {
    const sanitizedFileName = fileName
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 120);

    return sanitizedFileName || "material.jpg";
  }
}
