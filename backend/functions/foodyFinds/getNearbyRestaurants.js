const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');
const { checkRateLimit, incrementUsage } = require('../../shared/middleware/rateLimiter');

const DEFAULT_RADIUS_METERS = 5000;
const PLACES_API_BASE = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json';

/**
 * Get nearby restaurants using Google Places API
 * GET /foody-finds/nearby
 */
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

    const userTier = tier || 'free';
    if (userTier !== 'pro') {
      return {
        statusCode: 403,
        headers,
        body: JSON.stringify({ error: 'Foody Finds is a Pro feature' }),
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

    const rateCheck = await checkRateLimit(userId, 'foody_finds', userTier);
    if (!rateCheck.allowed) {
      return {
        statusCode: 429,
        headers,
        body: JSON.stringify({
          error: 'Foody Finds rate limit exceeded',
          remaining: rateCheck.remaining,
          resetAt: rateCheck.resetAt,
        }),
      };
    }

    const { latitude, longitude, radius } = event.queryStringParameters || {};
    const lat = Number(latitude);
    const lng = Number(longitude);
    const radiusMeters = Number(radius) || DEFAULT_RADIUS_METERS;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'latitude and longitude are required' }),
      };
    }

    const url = new URL(PLACES_API_BASE);
    url.searchParams.set('location', `${lat},${lng}`);
    url.searchParams.set('radius', String(radiusMeters));
    url.searchParams.set('type', 'restaurant');
    url.searchParams.set('key', apiKey);

    const response = await fetch(url.toString());
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Places API error:', response.status, errorText);
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'Failed to fetch nearby restaurants' }),
      };
    }

    const data = await response.json();
    const places = (data.results || []).map((place) => ({
      place_id: place.place_id,
      name: place.name,
      vicinity: place.vicinity,
      geometry: place.geometry,
      rating: place.rating,
      price_level: place.price_level,
      photos: place.photos?.map((photo) => ({
        photo_reference: photo.photo_reference,
      })),
      types: place.types,
    }));

    const responseBody = {
      success: true,
      status: data.status,
      places,
    };

    try {
      await incrementUsage(userId, 'foody_finds', userTier);
    } catch (error) {
      console.warn('Foody Finds usage increment failed:', error.message);
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(responseBody),
    };
  } catch (error) {
    console.error('Foody Finds nearby error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Failed to fetch nearby restaurants',
        message: error.message,
      }),
    };
  }
};
