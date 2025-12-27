const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = `ophem-rate-limits-${process.env.STAGE || 'staging'}`;
const RECAP_TTL_MS = 21 * 24 * 60 * 60 * 1000; // 21 days

const buildKey = (weekStart) => `weekly_recap_${weekStart}`;

async function getWeeklyRecap(userId, weekStart) {
  const result = await dynamodb.get({
    TableName: TABLE_NAME,
    Key: { userId, feature: buildKey(weekStart) },
  }).promise();

  const item = result.Item;
  if (!item || !item.recap) {
    return null;
  }

  if (item.expiresAt && Date.now() > item.expiresAt) {
    return null;
  }

  return item.recap;
}

async function setWeeklyRecap(userId, weekStart, recap) {
  const expiresAt = Date.now() + RECAP_TTL_MS;

  await dynamodb.put({
    TableName: TABLE_NAME,
    Item: {
      userId,
      feature: buildKey(weekStart),
      recap,
      expiresAt,
    },
  }).promise();
}

module.exports = {
  getWeeklyRecap,
  setWeeklyRecap,
};
