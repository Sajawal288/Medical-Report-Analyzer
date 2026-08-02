// Vercel serverless entry point.
// Vercel looks inside /api for functions; this file just hands off
// to the actual Express app defined in server.js.
const app = require('../server');

module.exports = app;
