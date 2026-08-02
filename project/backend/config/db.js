const mongoose = require('mongoose');
const dns = require('dns');

dns.setServers([
  '8.8.8.8',   // Google
  '1.1.1.1',   // Cloudflare
]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(
      `MongoDB Connected Successfully: ${conn.connection.host}`
    );
  } catch (error) {
    console.log('Error connecting to MongoDB');
    console.log(error.message);
    process.exit(1);
  }
};

module.exports = connectDB;