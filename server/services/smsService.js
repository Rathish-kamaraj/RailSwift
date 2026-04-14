const twilio = require('twilio');
require('dotenv').config();

let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  try {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  } catch (error) {
    console.warn("⚠ Twilio Initialization Failed (invalid credentials). SMS dispatch disabled.");
  }
}

/**
 * Sends a booking confirmation SMS.
 * @param {Object} bookingData - The data of the booking.
 */
const sendBookingSMS = async (bookingData) => {
  const { 
    phone, 
    pnr, 
    trainName, 
    trainNumber, 
    fromStation, 
    toStation, 
    journeyDate, 
    seatNumber, 
    coachNumber 
  } = bookingData;

  if (!phone || !twilioClient || !process.env.TWILIO_PHONE_NUMBER) {
    console.warn("SMS service not configured or phone number missing.");
    return false;
  }

  const message = `
Your RailSwift ticket is confirmed.
PNR: ${pnr}
Train: ${trainName} (${trainNumber})
${fromStation} → ${toStation}
Date: ${journeyDate}
Seat: ${coachNumber}-${seatNumber}
`.trim();

  try {
    await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone
    });
    console.log(`SMS sent successfully to ${phone}`);
    return true;
  } catch (error) {
    console.error("Error sending booking SMS:", error);
    return false;
  }
};

/**
 * Sends a ticket cancellation SMS.
 * @param {Object} bookingData - The data of the booking being cancelled.
 */
const sendCancellationSMS = async (bookingData) => {
  const { phone, pnr, refundAmount } = bookingData;

  if (!phone || !twilioClient || !process.env.TWILIO_PHONE_NUMBER) {
    console.warn("SMS service not configured or phone number missing.");
    return false;
  }

  const message = `
Your RailSwift ticket PNR: ${pnr} has been cancelled.
Refund: ₹${refundAmount} initiated to your account.
Account processing: 5-7 days.
`.trim();

  try {
    await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phone
    });
    console.log(`Cancellation SMS sent successfully to ${phone}`);
    return true;
  } catch (error) {
    console.error("Error sending cancellation SMS:", error);
    return false;
  }
};

module.exports = { sendBookingSMS, sendCancellationSMS };
