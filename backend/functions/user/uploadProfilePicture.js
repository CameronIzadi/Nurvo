const AWS = require('aws-sdk');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const db = require('../../shared/db/client');

const s3 = new AWS.S3();

const ALLOWED_IMAGE_TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  heic: 'image/heic',
  heif: 'image/heif',
};

/**
 * Get a pre-signed URL for uploading a profile picture
 * POST /user/profile-picture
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
    const contentType = body.content_type || ALLOWED_IMAGE_TYPES[extension];

    if (!contentType || !ALLOWED_IMAGE_TYPES[extension]) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Unsupported file type' }),
      };
    }

    const bucket = process.env.S3_PROFILE_PICTURES_BUCKET;
    if (!bucket) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'S3_PROFILE_PICTURES_BUCKET is not configured' }),
      };
    }

    // Use userId and timestamp as filename to avoid caching issues
    const timestamp = Date.now();
    const key = `users/${userId}/profile-${timestamp}.${extension}`;
    const uploadUrl = await s3.getSignedUrlPromise('putObject', {
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      Expires: 300,
    });

    const region = process.env.AWS_REGION || 'us-east-1';
    const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

    // Save the profile picture URL to the database
    await db.query(
      'UPDATE users SET profile_picture_url = $1, updated_at = NOW() WHERE id = $2',
      [fileUrl, userId]
    );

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
    console.error('Get profile picture upload URL error:', error);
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
