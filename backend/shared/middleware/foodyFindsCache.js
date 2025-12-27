const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = `ophem-rate-limits-${process.env.STAGE || 'staging'}`;
const TOP_MATCH_TTL_MS = 30 * 60 * 1000; // 30 minutes
const PHOTO_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MENU_TTL_MS = 60 * 60 * 1000; // 1 hour
const TOP_MATCH_FEATURE_KEY = 'foody_finds_top';

async function setTopRestaurant(userId, placeId) {
  const expiresAt = Date.now() + TOP_MATCH_TTL_MS;

  await dynamodb.put({
    TableName: TABLE_NAME,
    Item: {
      userId,
      feature: TOP_MATCH_FEATURE_KEY,
      place_id: placeId,
      expiresAt,
    },
  }).promise();
}

async function getTopRestaurant(userId) {
  const result = await dynamodb.get({
    TableName: TABLE_NAME,
    Key: { userId, feature: TOP_MATCH_FEATURE_KEY },
  }).promise();

  const item = result.Item;
  if (!item || !item.place_id) {
    return null;
  }

  if (item.expiresAt && Date.now() > item.expiresAt) {
    return null;
  }

  return item.place_id;
}

// Photo cache - keyed by photo reference (global, not per-user)
const buildPhotoKey = (photoReference) => `photo_${photoReference.substring(0, 50)}`;

async function getCachedPhoto(photoReference) {
  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { userId: 'global', feature: buildPhotoKey(photoReference) },
    }).promise();

    const item = result.Item;
    if (!item || !item.photo_data_url) {
      return null;
    }

    if (item.expiresAt && Date.now() > item.expiresAt) {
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
        userId: 'global',
        feature: buildPhotoKey(photoReference),
        photo_data_url: photoDataUrl,
        expiresAt,
      },
    }).promise();
  } catch (error) {
    console.warn('Photo cache set error:', error.message);
  }
}

// Menu recommendations cache - keyed by user + restaurant
const buildMenuKey = (restaurantId) => `menu_${restaurantId}`;

async function getCachedMenu(userId, restaurantId) {
  try {
    const result = await dynamodb.get({
      TableName: TABLE_NAME,
      Key: { userId, feature: buildMenuKey(restaurantId) },
    }).promise();

    const item = result.Item;
    if (!item || !item.menu_items) {
      return null;
    }

    if (item.expiresAt && Date.now() > item.expiresAt) {
      return null;
    }

    return item.menu_items;
  } catch (error) {
    console.warn('Menu cache get error:', error.message);
    return null;
  }
}

async function setCachedMenu(userId, restaurantId, menuItems) {
  try {
    const expiresAt = Date.now() + MENU_TTL_MS;
    await dynamodb.put({
      TableName: TABLE_NAME,
      Item: {
        userId,
        feature: buildMenuKey(restaurantId),
        menu_items: menuItems,
        expiresAt,
      },
    }).promise();
  } catch (error) {
    console.warn('Menu cache set error:', error.message);
  }
}

module.exports = {
  setTopRestaurant,
  getTopRestaurant,
  getCachedPhoto,
  setCachedPhoto,
  getCachedMenu,
  setCachedMenu,
};
