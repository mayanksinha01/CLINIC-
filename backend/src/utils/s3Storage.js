const { PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const s3 = require('../config/s3');
const env = require('../config/env');

const ALLOWED_CONTENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function assertAllowedFile(contentType, sizeBytes) {
  if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
    const AppError = require('./AppError');
    throw new AppError('Unsupported file type', 422, 'UNSUPPORTED_FILE_TYPE');
  }
  if (Number(sizeBytes) > 25 * 1024 * 1024) {
    const AppError = require('./AppError');
    throw new AppError('File too large', 413, 'FILE_TOO_LARGE');
  }
}

async function createUploadUrl(key, contentType) {
  const command = new PutObjectCommand({
    Bucket: env.aws.bucket,
    Key: key,
    ContentType: contentType,
    ServerSideEncryption: 'aws:kms'
  });
  return getSignedUrl(s3, command, { expiresIn: env.aws.signedUrlTtlSeconds });
}

async function createDownloadUrl(key) {
  const command = new GetObjectCommand({ Bucket: env.aws.bucket, Key: key });
  return getSignedUrl(s3, command, { expiresIn: env.aws.signedUrlTtlSeconds });
}

async function deleteObject(key) {
  await s3.send(new DeleteObjectCommand({ Bucket: env.aws.bucket, Key: key }));
}

module.exports = { assertAllowedFile, createUploadUrl, createDownloadUrl, deleteObject };
