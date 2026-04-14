const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const { sendBookingEmail, sendCancellationEmail } = require('./services/emailService');
const { startSimulation, getLiveTrainStatus } = require('./services/trainSimulation');

const app = express();
startSimulation(); // Start background live train simulation
app.use(cors());
app.use(express.json());

// Initialize SQLite Database
const db = new sqlite3.Database('./database.sqlite', (err) => {
  if (err) console.error("Database connection error:", err.message);
  else console.log("Connected to SQLite Local Database.");
});

// Initialize SQLite Schema
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS trains (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trainName TEXT NOT NULL,
    trainNumber TEXT UNIQUE NOT NULL,
    source TEXT NOT NULL,
    destination TEXT NOT NULL,
    departureTime TEXT,
    arrivalTime TEXT,
    price INTEGER
  )`);


  db.run(`CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    bookingId TEXT UNIQUE NOT NULL,
    pnr TEXT UNIQUE NOT NULL,
    trainName TEXT,
    trainNumber TEXT,
    fromStation TEXT,
    toStation TEXT,
    journeyDate TEXT,
    departureTime TEXT,
    arrivalTime TEXT,
    seatNumber TEXT,
    coachNumber TEXT,
    amount INTEGER,
    paymentStatus TEXT DEFAULT 'SUCCESS',
    status TEXT DEFAULT 'CONFIRMED',
    passengers TEXT,
    refundAmount INTEGER DEFAULT 0,
    refundStatus TEXT,
    cancelledAt DATETIME,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS wallet_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    amount REAL,
    type TEXT,
    description TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS seats (
    seatId INTEGER PRIMARY KEY AUTOINCREMENT,
    trainNumber TEXT NOT NULL,
    journeyDate TEXT NOT NULL,
    coachNumber TEXT NOT NULL,
    seatNumber TEXT NOT NULL,
    seatType TEXT,
    status TEXT DEFAULT 'AVAILABLE',
    lockSessionId TEXT,
    lockTime DATETIME,
    pnr TEXT,
    UNIQUE(trainNumber, journeyDate, coachNumber, seatNumber)
  )`);

  // Migration for existing tables
  const addCols = [
    { table: 'bookings', name: 'refundAmount', type: 'INTEGER DEFAULT 0' },
    { table: 'bookings', name: 'refundStatus', type: 'TEXT' },
    { table: 'bookings', name: 'cancelledAt', type: 'DATETIME' },
    { table: 'users', name: 'walletBalance', type: 'REAL DEFAULT 0' }
  ];

  addCols.forEach(col => {
    db.run(`ALTER TABLE ${col.table} ADD COLUMN ${col.name} ${col.type}`, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        // Suppress "duplicate column name" error in SQLite
      }
    });
  });
});

// JWT Secret Key (In production, load from process.env.JWT_SECRET)
const JWT_SECRET = process.env.JWT_SECRET || 'secret_railway_key_123';

// --- AUTHENTICATION ROUTES --- //

// Register
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const sql = `INSERT INTO users (name, email, password) VALUES (?, ?, ?)`;
    db.run(sql, [name, email, hashedPassword], function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Email already registered' });
        return res.status(500).json({ error: 'Database error' });
      }
      
      const token = jwt.sign({ id: this.lastID, name, email }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ message: 'User created successfully', token, user: { id: this.lastID, name, email } });
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error during registration' });
  }
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

  const sql = `SELECT * FROM users WHERE email = ?`;
  db.get(sql, [email], async (err, user) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(200).json({ message: 'Login successful', token, user: { id: user.id, name: user.name, email: user.email } });
  });
});

// --- VALIDATION MIDDLEWARE --- //
const validateBooking = (req, res, next) => {
  const { pnr, trainName, amount, email, passengers, journeyDate, lockSessionId } = req.body;
  
  if (!journeyDate) return res.status(400).json({ error: 'Journey date is required' });
  if (!pnr || pnr.length !== 10) return res.status(400).json({ error: 'Valid 10-digit PNR is required.' });
  if (!trainName) return res.status(400).json({ error: 'Train Name is required.' });
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Valid amount is required.' });
  if (!email || !/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ error: 'Valid email is required.' });
  if (!passengers || !Array.isArray(passengers) || passengers.length === 0) return res.status(400).json({ error: 'At least one passenger is required.' });
  if (!lockSessionId) return res.status(400).json({ error: 'Valid seat lock session is required.' });
  
  next();
};

// --- TRAIN TRACKING ROUTES --- //
app.get('/api/train/status/:query', async (req, res) => {
  try {
    const data = await getLiveTrainStatus(req.params.query, db);
    if (!data) return res.status(404).json({ error: 'Train or PNR not found or tracking unavailable' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// --- MESSAGING ROUTES --- //

app.post('/api/book-ticket', validateBooking, async (req, res, next) => {
  const { pnr, bookingId, trainName, trainNumber, fromStation, toStation, journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, amount, email, userId, passengers, lockSessionId } = req.body;

  try {
    const results = { emailSent: false, dbSaved: false };

    // 0. Finalize locked seats
    db.run(`UPDATE seats SET status = 'BOOKED', pnr = ? WHERE lockSessionId = ? AND status = 'LOCKED'`, [pnr, lockSessionId], function(err) {
      if (err) return next(err);

      // 1. Save to DB
      const insertSQL = `INSERT INTO bookings (userId, bookingId, pnr, trainName, trainNumber, fromStation, toStation, journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, amount, passengers) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      db.run(insertSQL, [
        userId || null, 
        bookingId || `BK${Math.floor(1000 + Math.random() * 9000)}`,
        pnr, 
        trainName, 
        trainNumber || '12000', 
        fromStation || 'NDLS',
        toStation || 'BCT',
        journeyDate || new Date().toISOString().split('T')[0], 
        departureTime || '06:00 AM',
        arrivalTime || '04:00 PM',
        seatNumber || '23',
        coachNumber || 'C4',
        amount, 
        JSON.stringify(passengers || [])
      ], async function(err) {
        if (err) console.error("DB Insert Error:", err);
        else results.dbSaved = true;

        // 2. Send Real Email ONLY
        const emailData = { 
          email, pnr, trainName, trainNumber, fromStation, toStation, 
          journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, 
          amount, passengers 
        };
        
        results.emailSent = await sendBookingEmail(emailData);

        res.status(200).json({ success: true, message: 'Ticket booked and notifications dispatched!', results });
      });
    });
  } catch (error) {
    console.error("Error booking ticket:", error);
    next(error); // Pass to global error handler
  }
});

const PORT = process.env.PORT || 5000;

// --- BOOKINGS & ADMIN ROUTES --- //

// Fetch Single Booking by PNR
app.get('/api/bookings/:pnr', (req, res) => {
  const { pnr } = req.params;
  console.log("Fetching booking for:", pnr);
  
  db.get(`SELECT * FROM bookings WHERE pnr = ?`, [pnr], (err, row) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!row) return res.status(404).json({ error: 'Booking not found' });
    res.json(row);
  });
});

// Fetch User Bookings
app.get('/api/bookings/my', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(401).json({ error: 'Unauthorized: User ID missing' });
  
  db.all(`SELECT * FROM bookings WHERE userId = ? ORDER BY id DESC`, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows || []);
  });
});

// Cancel Booking & Process Refund
app.post('/api/bookings/cancel/:pnr', (req, res) => {
  const { pnr } = req.params;
  
  if (!pnr) return res.status(400).json({ error: 'PNR required' });

  db.get(`SELECT * FROM bookings WHERE pnr = ?`, [pnr], async (err, booking) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'CANCELLED') return res.status(400).json({ error: 'Ticket already cancelled' });

    // 1. Calculate Refund
    const [year, month, day] = booking.journeyDate.split('-').map(Number);
    let hours = 10, minutes = 0;
    if (booking.departureTime && booking.departureTime.includes(':')) {
      let [time, modifier] = booking.departureTime.split(' ');
      let timeParts = time.split(':').map(Number);
      hours = timeParts[0];
      minutes = timeParts[1];
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
    }
    
    const journeyDateTime = new Date(year, month - 1, day, hours, minutes);
    const now = new Date();
    
    let hoursLeft = (journeyDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    // Fallback if NaN or if already passed (for testing/demo purposes)
    if (isNaN(hoursLeft) || hoursLeft <= 0) hoursLeft = 48; // Force >24h logic for corrupt DB values or past trains

    let refundPercent = 0;
    if (hoursLeft > 24) refundPercent = 0.9;
    else if (hoursLeft > 6) refundPercent = 0.7;
    else if (hoursLeft > 1) refundPercent = 0.5;
    else refundPercent = 0.5; // Demo fallback minimum

    const refundAmount = Math.round(booking.amount * refundPercent);

    // 2. Update DB, Wallet and Seats
    const updateSQL = `
      UPDATE bookings 
      SET status = 'CANCELLED', 
          refundAmount = ?, 
          refundStatus = 'Processed', 
          cancelledAt = CURRENT_TIMESTAMP 
      WHERE pnr = ?
    `;

    db.run(updateSQL, [refundAmount, pnr], async function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });

      // Free seats
      db.run(`UPDATE seats SET status = 'AVAILABLE', pnr = NULL, lockSessionId = NULL WHERE pnr = ?`, [pnr]);

      // Add to Wallet if userId exists
      if (booking.userId && refundAmount > 0) {
        db.run(`UPDATE users SET walletBalance = walletBalance + ? WHERE id = ?`, [refundAmount, booking.userId]);
        db.run(`INSERT INTO wallet_transactions (userId, amount, type, description) VALUES (?, ?, 'CREDIT', 'Ticket Cancellation Refund')`, [booking.userId, refundAmount]);
      }

      // 3. Dispatch Notifications (Email Only)
      const updatedData = { ...booking, refundAmount };
      await sendCancellationEmail(updatedData);

      res.json({ 
        success: true, 
        message: 'Ticket cancelled successfully',
        refundAmount,
        status: 'CANCELLED'
      });
    });
  });
});

// Old cancel route for compatibility (can be removed later if not used)
app.post('/api/bookings/cancel', (req, res) => {
  const { pnr } = req.body;
  if (!pnr) return res.status(400).json({ error: 'PNR required' });
  res.redirect(307, `/api/bookings/cancel/${pnr}`);
});

// Admin Stats
app.get('/api/admin/stats', (req, res) => {
  db.get(`SELECT COUNT(*) as totalBookings, SUM(amount) as revenue FROM bookings WHERE status != 'CANCELLED'`, [], (err, bookingStats) => {
    db.get(`SELECT COUNT(*) as activeTrains FROM trains`, [], (err, trainStats) => {
      db.get(`SELECT COUNT(*) as cancelledBookings FROM bookings WHERE status = 'CANCELLED'`, [], (err, cancelStats) => {
        const total = (bookingStats?.totalBookings || 0) + (cancelStats?.cancelledBookings || 0);
        res.json({
          totalBookings: total,
          revenue: bookingStats?.revenue || 0,
          activeTrains: (trainStats?.activeTrains || 0) + 142, // adding mock baseline
          cancelledTickets: cancelStats?.cancelledBookings || 0
        });
      });
    });
  });
});

// Admin All Bookings
app.get('/api/admin/bookings', (req, res) => {
  db.all(`SELECT * FROM bookings ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows || []);
  });
});

// Admin Cancel Booking
app.post('/api/admin/cancel/:pnr', (req, res) => {
  const { pnr } = req.params;
  
  if (!pnr) return res.status(400).json({ error: 'PNR required' });

  db.get(`SELECT * FROM bookings WHERE pnr = ?`, [pnr], async (err, booking) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'CANCELLED') return res.status(400).json({ error: 'Ticket already cancelled' });

    // 100% Refund for Admin
    const refundAmount = booking.amount;

    const updateSQL = `
      UPDATE bookings 
      SET status = 'CANCELLED', 
          refundAmount = ?, 
          refundStatus = 'Processed', 
          cancelledAt = CURRENT_TIMESTAMP 
      WHERE pnr = ?
    `;

    db.run(updateSQL, [refundAmount, pnr], async function(err) {
      if (err) return res.status(500).json({ error: 'Database error' });

      // Free seats
      db.run(`UPDATE seats SET status = 'AVAILABLE', pnr = NULL, lockSessionId = NULL WHERE pnr = ?`, [pnr]);

      // Add to Wallet if userId exists
      if (booking.userId && refundAmount > 0) {
        db.run(`UPDATE users SET walletBalance = walletBalance + ? WHERE id = ?`, [refundAmount, booking.userId]);
        db.run(`INSERT INTO wallet_transactions (userId, amount, type, description) VALUES (?, ?, 'CREDIT', 'Admin Ticket Cancellation Refund')`, [booking.userId, refundAmount]);
      }

      // Dispatch Notifications (Email Only)
      const updatedData = { ...booking, refundAmount };
      await sendCancellationEmail(updatedData);

      res.json({ 
        success: true, 
        message: 'Ticket cancelled successfully by Admin',
        refundAmount,
        status: 'CANCELLED'
      });
    });
  });
});

// --- WALLET ROUTES --- //

app.get('/api/wallet', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  db.get(`SELECT walletBalance FROM users WHERE id = ?`, [userId], (err, row) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ walletBalance: row ? row.walletBalance : 0 });
  });
});

app.get('/api/wallet/transactions', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  db.all(`SELECT * FROM wallet_transactions WHERE userId = ? ORDER BY id DESC`, [userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows || []);
  });
});

app.post('/api/wallet/add', (req, res) => {
  const { userId, amount } = req.body;
  if (!userId || !amount || amount <= 0) return res.status(400).json({ error: 'Invalid payload' });

  db.run(`UPDATE users SET walletBalance = walletBalance + ? WHERE id = ?`, [amount, userId], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    db.run(`INSERT INTO wallet_transactions (userId, amount, type, description) VALUES (?, ?, 'CREDIT', 'Added to Wallet')`, [userId, amount], () => {
      res.json({ success: true, message: 'Money added to wallet successfully' });
    });
  });
});

app.post('/api/bookings/pay-with-wallet', validateBooking, (req, res, next) => {
  const { pnr, bookingId, trainName, trainNumber, fromStation, toStation, journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, amount, email, userId, passengers, lockSessionId } = req.body;

  if (!userId) return res.status(401).json({ error: 'Must be logged in to pay with wallet' });

  db.get(`SELECT walletBalance FROM users WHERE id = ?`, [userId], (err, user) => {
    if (err || !user) return res.status(500).json({ error: 'Database error finding user' });
    
    if (user.walletBalance < amount) {
      return res.status(400).json({ error: 'Insufficient Wallet Balance' });
    }

    // Deduct
    db.run(`UPDATE users SET walletBalance = walletBalance - ? WHERE id = ?`, [amount, userId], (err) => {
      if (err) return res.status(500).json({ error: 'Error deducting wallet balance' });

      // Record transaction
      db.run(`INSERT INTO wallet_transactions (userId, amount, type, description) VALUES (?, ?, 'DEBIT', 'Ticket Booking')`, [userId, amount], async (err) => {
        // Finalize locked seats
        db.run(`UPDATE seats SET status = 'BOOKED', pnr = ? WHERE lockSessionId = ? AND status = 'LOCKED'`, [pnr, lockSessionId], function(err) {
          if (err) return next(err);

          // Now do standard booking insertion
          const results = { emailSent: false, dbSaved: false };

          const insertSQL = `INSERT INTO bookings (userId, bookingId, pnr, trainName, trainNumber, fromStation, toStation, journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, amount, paymentStatus, passengers) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PAID (WALLET)', ?)`;
          db.run(insertSQL, [
            userId, 
            bookingId || `WK${Math.floor(1000 + Math.random() * 9000)}`,
            pnr, trainName, trainNumber || '12000', fromStation || 'NDLS', toStation || 'BCT',
            journeyDate, departureTime || '06:00 AM', arrivalTime || '04:00 PM', seatNumber || '23', coachNumber || 'C4', amount, 
            JSON.stringify(passengers || [])
          ], async function(err) {
            if (err) console.error("DB Insert Error:", err);
            else results.dbSaved = true;

            // Dispatch Notifications (Email Only)
            const emailData = { email, pnr, trainName, trainNumber, fromStation, toStation, journeyDate, departureTime, arrivalTime, seatNumber, coachNumber, amount, passengers };
            results.emailSent = await sendBookingEmail(emailData);

            res.status(200).json({ success: true, message: 'Ticket booked successfully via Wallet!', results });
          });
        });
      });
    });
  });
});

// --- SEAT MANAGEMENT ROUTES --- //

app.get('/api/seats/:trainNumber/:journeyDate', (req, res) => {
  const { trainNumber, journeyDate } = req.params;

  // 1. Release expired locks natively (older than 5 mins)
  db.run(`UPDATE seats SET status = 'AVAILABLE', lockSessionId = NULL WHERE trainNumber = ? AND journeyDate = ? AND status = 'LOCKED' AND (strftime('%s', CURRENT_TIMESTAMP) - strftime('%s', lockTime)) > 300`, [trainNumber, journeyDate], function(err) {
    if (err) console.error("Error releasing locks:", err);

    // 2. See if seats exist
    db.all(`SELECT * FROM seats WHERE trainNumber = ? AND journeyDate = ? ORDER BY coachNumber ASC, CAST(SUBSTR(seatNumber, 2) AS INTEGER) ASC`, [trainNumber, journeyDate], (err, rows) => {
      if (err) return res.status(500).json({ error: 'Database error' });

      if (rows && rows.length > 0) {
        return res.json(rows);
      }

      // 3. Seed Mock Seats if empty (e.g. 2 Coaches, 24 Seats Each)
      const seatStatements = [];
      const coaches = ['C1', 'C2'];
      const seatingConfig = ['Window', 'Middle', 'Aisle', 'Aisle', 'Middle', 'Window'];

      coaches.forEach((coach) => {
        for (let i = 1; i <= 24; i++) {
          const type = seatingConfig[(i - 1) % 6];
          seatStatements.push(`('${trainNumber}', '${journeyDate}', '${coach}', 'S${i}', '${type}', 'AVAILABLE')`);
        }
      });

      const seedQuery = `INSERT INTO seats (trainNumber, journeyDate, coachNumber, seatNumber, seatType, status) VALUES ${seatStatements.join(', ')}`;

      db.run(seedQuery, [], function(seedErr) {
        if (seedErr) return res.status(500).json({ error: 'Database error seeding seats' });

        // Retrieve freshly seeded
        db.all(`SELECT * FROM seats WHERE trainNumber = ? AND journeyDate = ? ORDER BY coachNumber ASC, CAST(SUBSTR(seatNumber, 2) AS INTEGER) ASC`, [trainNumber, journeyDate], (e, r) => {
          if (e) return res.status(500).json({ error: 'Database error' });
          res.json(r);
        });
      });
    });
  });
});

app.post('/api/seats/lock', (req, res) => {
  const { trainNumber, journeyDate, seatIds, lockSessionId } = req.body;
  if (!trainNumber || !journeyDate || !seatIds || seatIds.length === 0 || !lockSessionId) {
    return res.status(400).json({ error: 'Invalid lock request payload' });
  }

  // Double check expired locally
  db.run(`UPDATE seats SET status = 'AVAILABLE', lockSessionId = NULL WHERE trainNumber = ? AND journeyDate = ? AND status = 'LOCKED' AND (strftime('%s', CURRENT_TIMESTAMP) - strftime('%s', lockTime)) > 300`, [trainNumber, journeyDate], () => {
    
    // Check if ALL requested seats are strictly AVAILABLE
    const placeholders = seatIds.map(() => '?').join(',');
    db.all(`SELECT seatId, status FROM seats WHERE seatId IN (${placeholders})`, seatIds, (err, rows) => {
      if (err) return res.status(500).json({ error: 'Database check error' });
      
      const unavailable = rows.filter(r => r.status !== 'AVAILABLE');
      if (unavailable.length > 0) {
        return res.status(409).json({ error: 'Concurrency conflict: One or more requested seats are no longer available.', unavailableIds: unavailable.map(u => u.seatId) });
      }

      // Lock them all cleanly!
      const lockQuery = `UPDATE seats SET status = 'LOCKED', lockSessionId = ?, lockTime = CURRENT_TIMESTAMP WHERE seatId IN (${placeholders}) AND status = 'AVAILABLE'`;
      db.run(lockQuery, [lockSessionId, ...seatIds], function(updateErr) {
        if (updateErr) return res.status(500).json({ error: 'Database lock fault' });
        
        // Assert we actually locked exactly how many requested (prevents micro-race condition)
        if (this.changes !== seatIds.length) {
          // Rollback the dirty locks we managed to grab
          db.run(`UPDATE seats SET status = 'AVAILABLE', lockSessionId = NULL WHERE lockSessionId = ?`, [lockSessionId]);
          return res.status(409).json({ error: 'Micro concurrency fault detected. Request aborted for integrity.' });
        }

        res.json({ success: true, message: 'Seats successfully locked for 5 minutes' });
      });
    });
  });
});

app.post('/api/seats/unlock', (req, res) => {
  const { lockSessionId } = req.body;
  if (!lockSessionId) return res.status(400).json({ error: 'lockSessionId required to release constraints' });

  db.run(`UPDATE seats SET status = 'AVAILABLE', lockSessionId = NULL WHERE lockSessionId = ? AND status = 'LOCKED'`, [lockSessionId], function(err) {
    if (err) return res.status(500).json({ error: 'Database unlocking fault' });
    res.json({ success: true, message: 'Cleanly flushed locks back to availability' });
  });
});

// --- GLOBAL ERROR HANDLER --- //
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    message: 'An unexpected error occurred. Please try again later.'
  });
});
app.listen(PORT, () => {
  console.log(`Backend Server running on http://localhost:${PORT}`);
  if (!process.env.EMAIL_USER) console.warn("⚠ EMAIL_USER missing in .env. Email dispatch disabled.");
  if (!process.env.TWILIO_ACCOUNT_SID) console.warn("⚠ TWILIO_ACCOUNT_SID missing in .env. SMS dispatch disabled.");
});
