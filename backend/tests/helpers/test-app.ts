import mongoose from "mongoose";

import type { createApp } from "../../src/app.js";

export type TestApp = ReturnType<typeof createApp>;

export const setupApp = async (): Promise<TestApp> => {
    const { connectDB } = await import("../../src/config/database.js");
    const { connectRedis } = await import("../../src/config/redis.config.js");
    const { createRateLimiters } = await import("../../src/config/rate-limiter.js");
    const { createApp } = await import("../../src/app.js");

    await connectDB();
    await connectRedis();

    return createApp(createRateLimiters());
}

export const clearData = async (): Promise<void> => {
    if (mongoose.connection.name !== "kiko_test") {
        throw new Error(`Refusing to clear database "${mongoose.connection.name}"`);
    }

    const collections = await mongoose.connection.db!.collections();
    for (const collection of collections) {
        await collection.deleteMany({});
    }

    const { redis } = await import("../../src/config/redis.config.js");
    await redis.flushDb();
}

export const teardown = async (): Promise<void> => {
    const { disconnectRedis, bullmqRedis } = await import("../../src/config/redis.config.js");
    const { disconnectDB } = await import("../../src/config/database.js");

    await disconnectRedis();
    await bullmqRedis.quit();
    await disconnectDB();
};