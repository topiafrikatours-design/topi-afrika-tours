const fs = require("fs");
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { google } = require('googleapis');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 8080;
const GOOGLE_SHEET_ID = process.env.GOOGLE_SHEET_ID;
const GOOGLE_SHEET_RANGE = process.env.GOOGLE_SHEET_RANGE || 'Sheet1!A:G';
const ALERT_EMAIL = process.env.ALERT_EMAIL || 'topiafrikatours@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;

app.set('trust proxy', 1);

// Security headers via Helmet (configured for Tailwind CDN, Google Fonts, and Unsplash images)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.tailwindcss.com'],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'https://images.unsplash.com',
          'https://placehold.co'
        ],
        connectSrc: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// Limit JSON request body size to prevent payload abuse
app.use(express.json({ limit: '10kb' }));

// Rate limiter for inquiry submissions (max 10 per 15 minutes per IP)
const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many inquiries submitted. Please try again in 15 minutes.'
  }
});

// Helper: sanitize plain text inputs and enforce max length
function cleanText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[<>]/g, '').slice(0, maxLength);
}

// Helper: append a validated inquiry row to Google Sheets using Application Default Credentials
async function appendInquiryToSheet(inquiry) {
  if (!GOOGLE_SHEET_ID) {
    console.warn('GOOGLE_SHEET_ID not set; skipping Google Sheets append.');
    return;
  }

  const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  const sheets = google.sheets({ version: 'v4', auth });

  await sheets.spreadsheets.values.append({
    spreadsheetId: GOOGLE_SHEET_ID,
    range: GOOGLE_SHEET_RANGE,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [[
        inquiry.receivedAt,
        inquiry.name,
        inquiry.email,
        inquiry.region,
        inquiry.month,
        inquiry.travelers,
        inquiry.notes
      ]]
    }
  });
}

// Helper: send an instant email alert via Gmail SMTP (using an App Password)
async function sendInquiryEmail(inquiry) {
  if (!GMAIL_APP_PASSWORD) {
    console.warn('GMAIL_APP_PASSWORD not set; skipping email alert.');
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: ALERT_EMAIL,
      pass: GMAIL_APP_PASSWORD
    }
  });

  const subject = `New Safari Inquiry: ${inquiry.name} (${inquiry.region || 'General'})`;
  const text = [
    'You have received a new inquiry on Topi Afrika Tours:',
    '',
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Circuit / Safari: ${inquiry.region || 'Not specified'}`,
    `Target Month: ${inquiry.month || 'Not specified'}`,
    `Party Size: ${inquiry.travelers || 'Not specified'}`,
    `Notes: ${inquiry.notes || 'None'}`,
    `Received At: ${inquiry.receivedAt}`
  ].join('\n');

  await transporter.sendMail({
    from: `"Topi Afrika Tours Website" <${ALERT_EMAIL}>`,
    to: ALERT_EMAIL,
    replyTo: inquiry.email,
    subject,
    text
  });
}

// Helper: basic email format check
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Serve static frontend files from /public
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Health check endpoint for Google Cloud Run
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'healthy' });
});

// Public business info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    service: 'Topi Afrika Tours',
    contactEmail: 'topiafrikatours@gmail.com',
    whatsappNumber: '+254 769479469',
    vehiclePlate: 'KDT 699X'
  });
});

// Protected & validated inquiry submission endpoint
app.post('/api/inquiries', inquiryLimiter, async (req, res) => {
  try {
    const name = cleanText(req.body.name, 120);
    const email = cleanText(req.body.email, 160);
    const region = cleanText(req.body.region || req.body.safari, 200);
    const month = cleanText(req.body.month || req.body.date, 40);
    const travelers = cleanText(req.body.travelers, 60);
    const notes = cleanText(req.body.notes, 1000);

    if (!name || !email || !isValidEmail(email)) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid full name and email address.'
      });
    }

    const inquiryRecord = {
      name,
      email,
      region,
      month,
      travelers,
      notes,
      receivedAt: new Date().toISOString()
    };

    console.log('Validated Inquiry Received:', JSON.stringify(inquiryRecord));

    // Save to Google Sheets (if configured)
    await appendInquiryToSheet(inquiryRecord);

    // Send instant email alert (don't fail the whole request if email alone fails)
    try {
      await sendInquiryEmail(inquiryRecord);
    } catch (emailErr) {
      console.error('Failed to send email alert:', emailErr.message);
    }

    return res.status(200).json({
      status: 'ok',
      message: 'Inquiry received safely.'
    });
  } catch (err) {
    console.error('Error processing inquiry:', err.message);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error.'
    });
  }
});

// Serve public/index.html on the main homepage URL
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Fallback for unknown API routes
app.use('/api', (req, res) => {

app.get("/api/images", (req, res) => {
const publicDir = path.join(__dirname, "../public");
const imagesRoot = path.join(publicDir, "images");
const allowed = /\.(jpe?g|png|webp|avif)$/i;
const results = [];
function walk(dir) {
if (!fs.existsSync(dir)) return;
for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
  const full = path.join(dir, entry.name);
  if (entry.isDirectory()) walk(full);
  else if (allowed.test(entry.name)) {
    const rel = path.relative(publicDir, full).split(path.sep).join("/");
    results.push({ name: entry.name, url: "/" + rel.split("/").map(encodeURIComponent).join("/") });
  }
}
}
walk(imagesRoot);
res.json({ count: results.length, images: results });
});

  res.status(404).json({ status: 'error', message: 'API route not found.' });
});

app.listen(PORT, () => {
  console.log(`Topi Afrika Tours hardened server running on port ${PORT}`);
});