const { SESv2Client, SendEmailCommand } = require("@aws-sdk/client-sesv2");

const ses = new SESv2Client({ region: process.env.SES_REGION || 'us-east-1' });

/**
 * Sends a feedback email using Amazon SES
 */
async function sendFeedbackEmail({ subject, text, replyTo }) {
  const command = new SendEmailCommand({
    FromEmailAddress: process.env.SES_FROM_EMAIL,
    Destination: {
      ToAddresses: [process.env.SUPPORT_TO_EMAIL]
    },
    ReplyToAddresses: replyTo,
    Content: {
      Simple: {
        Subject: { Data: subject },
        Body: {
          Text: { Data: text }
        }
      }
    }
  });

  return ses.send(command);
}

module.exports = { sendFeedbackEmail };
