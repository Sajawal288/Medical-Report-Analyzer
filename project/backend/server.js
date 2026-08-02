const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const connectDB = require('./config/db');
connectDB();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: 'https://medical-analyser-plk1.vercel.app/' }));

app.use(express.json());

app.use(
  '/uploads',
  express.static(
    path.join(__dirname, 'uploads')
  )
);

app.use(
  '/api/auth',
  require('./routes/authRoutes')
);

app.use(
  '/api/reports',
  require('./routes/reportRoutes')
);

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  );
});