const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const connectDB = require('./config/db');

// connectDB() is async and was previously called without awaiting it,
// so on a fresh serverless cold start a request could reach a route
// before Mongoose finished connecting. Mongoose then buffers the DB
// operation and, if the connection doesn't finish within ~10s, throws
// "buffering timed out" — which is exactly the intermittent error we
// were seeing. We now store the connection promise once per warm
// container and await it in middleware before any route runs.
const dbReady = connectDB();
dbReady.catch(() => {}); // avoid unhandled-rejection warning; real handling is in the middleware below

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

// Block every request until the DB connection this container established
// is actually ready. On warm containers dbReady is already resolved, so
// this adds no meaningful delay.
app.use(async (req, res, next) => {
  try {
    await dbReady;
    next();
  } catch (error) {
    res.status(503).json({
      message: 'Database unavailable, please try again shortly.',
    });
  }
});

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