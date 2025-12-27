const AWS = require('aws-sdk');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = `ophem-rate-limits-${process.env.STAGE || 'staging'}`;
const NEXT_STEP_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const buildKey = (dateKey) => `next_step_${dateKey}`;

async function getNextStep(userId, dateKey) {
  const result = await dynamodb.get({
    TableName: TABLE_NAME,
    Key: { userId, feature: buildKey(dateKey) },
  }).promise();

  const item = result.Item;
  if (!item || !item.nextStep) {
    return null;
  }

  if (item.expiresAt && Date.now() > item.expiresAt) {
    return null;
  }

  return item.nextStep;
}

async function setNextStep(userId, dateKey, nextStep) {
  const expiresAt = Date.now() + NEXT_STEP_TTL_MS;

  await dynamodb.put({
    TableName: TABLE_NAME,
    Item: {
      userId,
      feature: buildKey(dateKey),
      nextStep,
      expiresAt,
    },
  }).promise();
}

module.exports = {
  getNextStep,
  setNextStep,
};
