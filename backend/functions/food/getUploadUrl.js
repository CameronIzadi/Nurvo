const AWS = require('aws-sdk');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const s3 = new AWS.S3();

const ALLOWED_IMAGE_TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
};

/**
 * Get a pre-signed URL for uploading a food photo
 * POST /food/upload-url
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    const body = JSON.parse(event.body || '{}');
    const extension = String(body.file_extension || 'jpg').toLowerCase();
    const contentType = ALLOWED_IMAGE_TYPES[extension];

    if (!contentType) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Unsupported file type' }),
      };
    }

    if (body.content_type && body.content_type !== contentType) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Content type does not match file extension' }),
      };
    }

    const bucket = process.env.S3_BUCKET;
    if (!bucket) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'S3_BUCKET is not configured' }),
      };
    }

    const key = `users/${userId}/meals/${Date.now()}.${extension}`;
    const uploadUrl = await s3.getSignedUrlPromise('putObject', {
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      Expires: 300,
    });

    const region = process.env.AWS_REGION || 'us-east-1';
    const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        upload_url: uploadUrl,
        file_url: fileUrl,
        key,
      }),
    };
  } catch (error) {
    console.error('Get upload URL error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to get upload URL',
        message: error.message,
      }),
    };
  }
};
