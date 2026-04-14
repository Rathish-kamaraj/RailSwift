const nodemailer = require('nodemailer');
const QRCode = require('qrcode');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/**
 * Sends a booking confirmation email.
 * @param {Object} bookingData - The data of the booking.
 */
const sendBookingEmail = async (bookingData) => {
  const { 
    email, 
    pnr, 
    trainName, 
    trainNumber, 
    fromStation, 
    toStation, 
    journeyDate, 
    departureTime, 
    arrivalTime, 
    seatNumber, 
    coachNumber, 
    amount, 
    passengers,
    status 
  } = bookingData;

  if (!email || !process.env.EMAIL_USER) {
    console.warn("Email service not configured or email missing.");
    return false;
  }

  const passengerNames = passengers.map(p => p.name).join(', ');

  // Generate QR Code data
  const ticketInfo = {
    pnr,
    train: `${trainName} (${trainNumber})`,
    from: fromStation,
    to: toStation,
    journeyDate,
    departure: departureTime,
    arrival: arrivalTime,
    seat: `${coachNumber}-${seatNumber}`,
    fare: amount,
    status: status || 'CONFIRMED',
    passenger: passengerNames
  };

  let qrCodeDataUrl = '';
  try {
    qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(ticketInfo));
  } catch (err) {
    console.error("QR Code generation failed:", err);
  }

  const mailOptions = {
    from: `"RailSwift Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `RailSwift Booking Confirmation – Ticket Confirmed [PNR: ${pnr}]`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #0a66c2; color: #fff; padding: 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">Booking Confirmed!</h1>
        </div>
        <div style="padding: 20px;">
          <p>Hello,</p>
          <p>Your ticket for journey on <strong>${trainName} (${trainNumber})</strong> is successfully booked.</p>
          
          <div style="background-color: #f9f9f9; padding: 15px; border-radius: 4px; margin-bottom: 20px;">
            <p style="margin: 0;"><strong>PNR Number:</strong> ${pnr}</p>
            <p style="margin: 5px 0 0 0;"><strong>Booking Status:</strong> <span style="color: #10b981; font-weight: bold;">${status || 'CONFIRMED'}</span></p>
          </div>

          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>Journey Date:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${journeyDate}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>From:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${fromStation}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>To:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${toStation}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>Departure:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${departureTime}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>Arrival:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${arrivalTime}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>Coach & Seat:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right;">${coachNumber}-${seatNumber}</td>
            </tr>
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee;"><strong>Total Fare:</strong></td>
              <td style="padding: 10px 0; border-bottom: 1px solid #eee; text-align: right; font-weight: bold;">₹${amount}</td>
            </tr>
          </table>

          <div style="margin-top: 20px;">
            <strong>Passengers:</strong><br/>
            ${passengerNames}
          </div>

          ${qrCodeDataUrl ? `
          <div style="margin-top: 30px; text-align: center; border: 1px dashed #ccc; padding: 20px; border-radius: 8px;">
            <p style="margin: 0 0 10px 0; font-weight: bold; color: #555;">Digital Verification</p>
            <img src="cid:ticketqr" width="180" alt="Ticket QR Code" />
            <p style="margin: 10px 0 0 0; font-size: 0.85rem; color: #777;">Scan QR at station for ticket verification</p>
          </div>
          ` : ''}

          <div style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; font-size: 12px; color: #777; text-align: center;">
            <p>Thank you for choosing RailSwift! Have a safe journey.</p>
            <p>&copy; 2026 RailSwift Railway Booking System</p>
          </div>
        </div>
      </div>
    `,
    attachments: qrCodeDataUrl ? [
      {
        filename: 'ticket-qr.png',
        path: qrCodeDataUrl,
        cid: 'ticketqr'
      }
    ] : []
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error("Error sending booking email:", error);
    return false;
  }
};

/**
 * Sends a ticket cancellation email.
 * @param {Object} bookingData - The data of the booking being cancelled.
 */
const sendCancellationEmail = async (bookingData) => {
  const { email, pnr, trainName, refundAmount, amount } = bookingData;

  if (!email || !process.env.EMAIL_USER) {
    console.warn("Email service not configured or email missing.");
    return false;
  }

  const mailOptions = {
    from: `"RailSwift Support" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `RailSwift Ticket Cancelled – Refund Initiated [PNR: ${pnr}]`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #dc2626; color: #fff; padding: 20px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">Ticket Cancelled</h1>
        </div>
        <div style="padding: 20px;">
          <p>Hello,</p>
          <p>This is to confirm that your ticket for PNR <strong>${pnr}</strong> (${trainName}) has been successfully cancelled.</p>
          
          <div style="background-color: #fef2f2; border: 1px solid #fee2e2; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <p style="margin: 0; color: #991b1b;"><strong>Refund Summary:</strong></p>
            <p style="margin: 10px 0 5px 0;">Total Applied Amount: ₹${amount}</p>
            <p style="margin: 0;">Refund Amount Credited: <strong style="font-size: 1.2rem; color: #dc2626;">₹${refundAmount}</strong></p>
          </div>

          <p>The refund will be processed to your original payment method within 5-7 business days.</p>

          <div style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px; font-size: 12px; color: #777; text-align: center;">
            <p>Visit RailSwift to plan another journey soon!</p>
            <p>&copy; 2026 RailSwift Railway Booking System</p>
          </div>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Cancellation email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error("Error sending cancellation email:", error);
    return false;
  }
};

module.exports = { sendBookingEmail, sendCancellationEmail };
