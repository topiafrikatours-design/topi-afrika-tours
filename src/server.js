const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());

// Serve static files from the root folder (where index.html lives)
app.use(express.static(__dirname));

// Keep your existing JSON info on /api/info instead of blocking "/"
app.get('/api/info', (req, res) => {
  res.json({
    service: 'Topi Afrika Tours',
    contactEmail: 'tours@topiafrika.com',
    whatsappNumber: '+254 769479469',
    vehiclePlate: 'KDT 699X'
  });
});

// Handle inquiry form submissions from index.html
app.post('/api/inquiries', (req, res) => {
  console.log('New Inquiry Received:', req.body);
  res.status(200).json({ status: 'ok', message: 'Inquiry received' });
});

// Serve index.html on the main homepage URL
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Topi Afrika Tours server running on port ${PORT}`);
});
