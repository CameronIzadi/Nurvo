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
 * Get a pre-signed URL for uploading a progress photo
 * POST /user/progress-photo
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
    const photoType = body.photo_type || 'progress'; // 'before', 'progress', 'after'
    const weightKg = body.weight_kg || null;
    const notes = body.notes || null;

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

    // Use userId and timestamp as filename
    const timestamp = Date.now();
    const key = `users/${userId}/progress/${photoType}-${timestamp}.${extension}`;
    const uploadUrl = await s3.getSignedUrlPromise('putObject', {
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      Expires: 300,
    });

    const region = process.env.AWS_REGION || 'us-east-1';
    const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

    // Insert progress photo record
    const result = await db.query(
      `INSERT INTO progress_photos (user_id, photo_url, photo_type, weight_kg, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, photo_url, photo_type, weight_kg, notes, taken_at`,
      [userId, fileUrl, photoType, weightKg, notes]
    );

    // If this is a 'before' photo, also update user_profiles
    if (photoType === 'before') {
      await db.query(
        `UPDATE user_profiles SET before_photo_url = $1 WHERE user_id = $2`,
        [fileUrl, userId]
      );
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        upload_url: uploadUrl,
        file_url: fileUrl,
        photo: result.rows[0],
      }),
    };
  } catch (error) {
    console.error('Upload progress photo error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to upload progress photo',
        message: error.message,
      }),
    };
  }
};
