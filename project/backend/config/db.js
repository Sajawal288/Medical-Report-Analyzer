const mongoose = require('mongoose');
const dns = require('dns');

// Node's dns module (used internally to resolve the SRV record behind
// mongodb+srv:// URIs) sometimes fails with ECONNREFUSED on Windows even
// when the system's own DNS/network is working fine — Node can end up
// pointed at a resolver that doesn't answer SRV queries. Pinning it to
// public resolvers here fixes that at the code level, independent of
// whatever the OS network settings are doing.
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

    return conn;
  } catch (error) {
    console.log('Error connecting to MongoDB');
    console.log(error.message);
    // Note: we deliberately do NOT call process.exit(1) here.
    // On Vercel, process.exit() kills the entire serverless function
    // process, turning any DB hiccup into a hard 500 for every request.
    // Instead we re-throw so server.js's middleware can catch this and
    // respond with a clean 503 for just the affected request(s).
    throw error;
  }
};

module.exports = connectDB;