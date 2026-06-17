const { S3Client } = require('@aws-sdk/client-s3');
const env = require('./env');

const s3 = new S3Client({ region: env.aws.region });

module.exports = s3;
