const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// Point to the "public" folder (one level up from "src")
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// Keep your JSON info on /api/info instead of blocking "/"
app.get('/api/info', (req, res) => {
  res.json({
    service: 'Topi Afrika Tours',
    contactEmail: 'tours@topiafrika.com',
    whatsappNumber: '+254 769479469',
    vehiclePlate: 'KDT 699X'
  });
});

// Handle inquiry form submissions
app.post('/api/inquiries', (req, res) => {
  console.log('New Inquiry Received:', req.body);
  res.status(200).json({ status: 'ok', message: 'Inquiry received' });
});

// Serve public/index.html on the main homepage URL
app.get('/', (req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Topi Afrika Tours server running on port ${PORT}`);
});