const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 8080;

// Trust Cloud Run's reverse proxy so rate limiting reads the real client IP
app.set('trust proxy', 1);

// 1. Security Headers (Helmet)
// Content Security Policy is tuned to allow your Tailwind CDN, Google Fonts, and Unsplash images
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

// 2. Limit request body size to prevent payload crash attacks
app.use(express.json({ limit: '10kb' }));

// 3. Rate Limiting for API routes (protects against spam & bots)
const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 inquiry submissions per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many inquiries submitted. Please try again in 15 minutes.'
  }
});

// Helper: sanitize and trim incoming strings safely
function cleanText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/[<>]/g, '').slice(0, maxLength);
}

// Helper: basic email format check
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// 4. Serve static frontend files from /public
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
app.post('/api/inquiries', inquiryLimiter, (req, res) => {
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
  res.status(404).json({ status: 'error', message: 'API route not found.' });
});

app.listen(PORT, () => {
  console.log(`Topi Afrika Tours hardened server running on port ${PORT}`);
});