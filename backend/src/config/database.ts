import mongoose from "mongoose";
import { env } from "./env.js";
import logger, { logError } from "./logger.js";

const connectDB = async () => {
    try {
        await mongoose.connect(env.MONGO_URI);
        logger.info("Database connected successfully.");
    } catch (error) {
        logError("Database connection error:", error);
        process.exit(1);
    }
}

const disconnectDB = async () => {
    await mongoose.disconnect();
    logger.info("Database disconnected.");
}

export { connectDB, disconnectDB };
