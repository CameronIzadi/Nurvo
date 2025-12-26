const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = `ophem-rate-limits-${process.env.STAGE || 'staging'}`;
const TOP_MATCH_TTL_MS = 30 * 60 * 1000; // 30 minutes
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

module.exports = {
  setTopRestaurant,
  getTopRestaurant,
};
