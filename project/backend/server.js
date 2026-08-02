const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

// In production, set FRONTEND_URL to your deployed Vercel frontend URL
// (e.g. https://your-frontend.vercel.app). Falls back to allowing all
// origins for local development.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
  })
);

app.use(express.json());

app.use(
  '/api/auth',
  require('./routes/authRoutes')
);

app.use(
  '/api/reports',
  require('./routes/reportRoutes')
);

// On Vercel the app is invoked as a serverless function via api/index.js,
// so we don't want to call app.listen() there — Vercel manages the
// listening/port itself. Locally (and on any traditional host like
// Render/Railway) we still want the usual app.listen() behavior.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(
      `Server running on http://localhost:${PORT}`
    );
  });
}

module.exports = app;