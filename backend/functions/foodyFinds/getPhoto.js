const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { getCachedPhoto, setCachedPhoto } = require('../../shared/middleware/foodyFindsCache');

const PLACES_PHOTO_BASE = 'https://maps.googleapis.com/maps/api/place/photo';
const DEFAULT_MAX_WIDTH = 600;
const MAX_WIDTH_LIMIT = 800;

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { userId, tier, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    if (tier !== 'pro') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Foody Finds is a Pro feature' }),
      };
    }

    const params = event.queryStringParameters || {};
    const photoReference = params.photo_reference;
    const maxWidth = Number(params.max_width) || DEFAULT_MAX_WIDTH;

    if (!photoReference) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'photo_reference is required' }),
      };
    }

    // Check cache first
    const cached = await getCachedPhoto(photoReference);
    if (cached) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ success: true, photo_data_url: cached, source: 'cache' }),
      };
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ error: 'Google Places API key is not configured' }),
      };
    }

    const width = Math.min(Math.max(maxWidth, 100), MAX_WIDTH_LIMIT);
    const isV1Photo = photoReference.startsWith('places/');
    const url = isV1Photo
      ? new URL(`https://places.googleapis.com/v1/${photoReference}/media`)
      : new URL(PLACES_PHOTO_BASE);

    if (isV1Photo) {
      url.searchParams.set('maxWidthPx', String(width));
      url.searchParams.set('key', apiKey);
    } else {
      url.searchParams.set('maxwidth', String(width));
      url.searchParams.set('photo_reference', photoReference);
      url.searchParams.set('key', apiKey);
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Places photo error:', response.status, errorText);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch photo' }),
      };
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString('base64');
    const dataUrl = `data:${contentType};base64,${base64}`;

    // Cache the photo
    await setCachedPhoto(photoReference, dataUrl);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, photo_data_url: dataUrl }),
    };
  } catch (error) {
    console.error('Foody Finds photo error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to fetch photo',
        message: error.message,
      }),
    };
  }
};
