const axios = require('axios');
const { verifyToken, unauthorizedResponse } = require('../../shared/auth/verifyToken');

const OPENFOODFACTS_API = 'https://world.openfoodfacts.org/api/v2/product';

/**
 * Transform OpenFoodFacts response to app meal schema
 */
function transformProduct(product) {
  const nutriments = product.nutriments || {};

  // Get per-serving values if available, otherwise per-100g
  const servingSize = product.serving_size || '100g';
  const hasServingData = nutriments['energy-kcal_serving'] !== undefined;

  const suffix = hasServingData ? '_serving' : '_100g';

  return {
    food_name: product.product_name || product.generic_name || 'Unknown Product',
    calories: Math.round(nutriments[`energy-kcal${suffix}`] || 0),
    protein_g: Math.round(nutriments[`proteins${suffix}`] || 0),
    carbs_g: Math.round(nutriments[`carbohydrates${suffix}`] || 0),
    fat_g: Math.round(nutriments[`fat${suffix}`] || 0),
    serving_size: servingSize,
    brand: product.brands || null,
    image_url: product.image_front_url || product.image_url || null,
    confidence: 1.0,
  };
}

/**
 * Validate barcode format (EAN-13, EAN-8, UPC-A, UPC-E)
 */
function isValidBarcode(barcode) {
  if (!barcode || typeof barcode !== 'string') return false;
  const cleaned = barcode.replace(/\D/g, '');
  return [8, 12, 13, 14].includes(cleaned.length);
}

/**
 * Look up food product by barcode using OpenFoodFacts API
 * POST /food/barcode
 *
 * Request: { barcode: string }
 * Response: { success: boolean, found: boolean, data?: {...} }
 */
exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  };

  try {
    // Verify JWT token
    const { userId, error: authError } = verifyToken(event);
    if (authError || !userId) {
      return unauthorizedResponse(authError);
    }

    // Parse request body
    const rawBody = event.isBase64Encoded
      ? Buffer.from(event.body || '', 'base64').toString('utf8')
      : event.body;
    const body = rawBody ? JSON.parse(rawBody) : {};

    const { barcode } = body;

    if (!isValidBarcode(barcode)) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Invalid barcode format',
        }),
      };
    }

    // Clean barcode (remove non-digits)
    const cleanBarcode = barcode.replace(/\D/g, '');

    // Fetch from OpenFoodFacts
    const response = await axios.get(`${OPENFOODFACTS_API}/${cleanBarcode}.json`, {
      timeout: 8000,
      headers: {
        'User-Agent': 'Ophem Nutrition App - https://ophem.app',
      },
    });

    // Check if product was found
    if (response.data.status !== 1 || !response.data.product) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          found: false,
          barcode: cleanBarcode,
        }),
      };
    }

    const product = response.data.product;
    const transformedData = transformProduct(product);

    // Validate we have at least calories or other nutrition data
    if (!transformedData.calories && transformedData.calories !== 0) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          found: false,
          barcode: cleanBarcode,
          reason: 'Product found but missing nutrition data',
        }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        found: true,
        data: {
          ...transformedData,
          barcode: cleanBarcode,
        },
      }),
    };

  } catch (error) {
    console.error('Barcode lookup error:', error);

    // Handle timeout specifically
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return {
        statusCode: 504,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Request timeout - please try again',
        }),
      };
    }

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        success: false,
        error: 'Failed to look up barcode',
      }),
    };
  }
};
