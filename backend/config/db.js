const path = require("path");
const mongoose = require("mongoose");

let connecting = null;
let memoryServer = null;

// Connects once and reuses the connection (serverless friendly). Without
// MONGODB_URI in development, it starts a local MongoDB that keeps its data
// in backend/.data, and fills a fresh one with the sample menu, so the
// project runs with zero setup.
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connecting) return connecting;

  connecting = (async () => {
    let uri = process.env.MONGODB_URI;
    if (!uri) {
      if (process.env.NODE_ENV === "production") throw new Error("MONGODB_URI is not set");
      const { MongoMemoryServer } = require("mongodb-memory-server");
      const dbPath = path.join(__dirname, "..", ".data", "db");
      require("fs").mkdirSync(dbPath, { recursive: true });
      memoryServer = await MongoMemoryServer.create({
        binary: { version: process.env.MONGOMS_VERSION || "7.0.24" },
        instance: { dbPath, storageEngine: "wiredTiger", port: Number(process.env.LOCAL_DB_PORT) || 27027 },
      });
      uri = memoryServer.getUri("cakebykhansa");
      console.log(`[db] No MONGODB_URI set - using the local development database (${dbPath})`);
    }
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    if (memoryServer) {
      const Product = require("../models/Product");
      if ((await Product.estimatedDocumentCount()) === 0) {
        console.log("[db] Empty database - adding the sample menu");
        await require("../seeder").seed({ quiet: true });
      }
    }
    return mongoose.connection;
  })();

  try {
    return await connecting;
  } catch (error) {
    connecting = null;
    throw error;
  }
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
}

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
