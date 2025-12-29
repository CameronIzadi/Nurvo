const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME =
  process.env.FOODY_FINDS_CACHE_TABLE || `ophem-foody-finds-cache-${process.env.STAGE || 'staging'}`;
const PHOTO_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MENU_TEXT_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const REC_RESULT_TTL_MS = 60 * 60 * 1000; // 1 hour

// Photo cache - keyed by photo reference (global, not per-user)
const buildPhotoKey = (photoReference) => `PHOTO#${photoReference.substring(0, 50)}`;

async function getCachedPhoto(photoReference) {
  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { pk: buildPhotoKey(photoReference) },
    }).promise();

    const item = result.Item;
    if (!item || !item.photo_data_url) {
      return null;
    }

    if (item.expires_at && Date.now() > item.expires_at) {
      return null;
    }

    return item.photo_data_url;
  } catch (error) {
    console.warn('Photo cache get error:', error.message);
    return null;
  }
}

async function setCachedPhoto(photoReference, photoDataUrl) {
  try {
    const expiresAt = Date.now() + PHOTO_TTL_MS;
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: {
        pk: buildPhotoKey(photoReference),
        photo_data_url: photoDataUrl,
        expires_at: expiresAt,
      },
    }).promise();
  } catch (error) {
    console.warn('Photo cache set error:', error.message);
  }
}

const buildMenuTextKey = (placeId, mealType) =>
  `MENU_TEXT#${placeId}#${mealType || 'any'}`;

const buildRecResultKey = (placeId, constraintsHash) =>
  `REC_RESULT#${placeId}#${constraintsHash}`;

async function getMenuText(placeId, mealType) {
  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { pk: buildMenuTextKey(placeId, mealType) },
    }).promise();

    const item = result.Item;
    if (!item || !item.text_summary) {
      return null;
    }

    if (item.expires_at && Date.now() > item.expires_at) {
      return null;
    }

    return item.text_summary;
  } catch (error) {
    console.warn('Menu text cache get error:', error.message);
    return null;
  }
}

async function setMenuText(placeId, mealType, textSummary) {
  try {
    const expiresAt = Date.now() + MENU_TEXT_TTL_MS;
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: {
        pk: buildMenuTextKey(placeId, mealType),
        text_summary: textSummary,
        expires_at: expiresAt,
      },
    }).promise();
  } catch (error) {
    console.warn('Menu text cache set error:', error.message);
  }
}

async function getRecResult(placeId, constraintsHash) {
  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { pk: buildRecResultKey(placeId, constraintsHash) },
    }).promise();

    const item = result.Item;
    if (!item || !item.rec_result) {
      return null;
    }

    if (item.expires_at && Date.now() > item.expires_at) {
      return null;
    }

    return item.rec_result;
  } catch (error) {
    console.warn('Rec result cache get error:', error.message);
    return null;
  }
}

async function setRecResult(placeId, constraintsHash, recResult) {
  try {
    const expiresAt = Date.now() + REC_RESULT_TTL_MS;
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: {
        pk: buildRecResultKey(placeId, constraintsHash),
        rec_result: recResult,
        expires_at: expiresAt,
      },
    }).promise();
  } catch (error) {
    console.warn('Rec result cache set error:', error.message);
  }
}

module.exports = {
  getCachedPhoto,
  setCachedPhoto,
  getMenuText,
  setMenuText,
  getRecResult,
  setRecResult,
};
