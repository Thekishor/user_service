import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import request from "supertest";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { bullmqRedis } from "../../src/config/redis.config.js";

// Mock the email queue so no email is sent and no worker is needed.
jest.unstable_mockModule("../../src/queues/email.queue.ts", () => ({
    emailQueue: {
        add: jest.fn(),
        close: jest.fn()
    },
}));

const { createApp } = await import("../../src/app.js");
const { createRateLimiters } = await import("../../src/config/rate-limiter.js");
const { connectDB, disconnectDB } = await import("../../src/config/database.js");
const { connectRedis, disconnectRedis } = await import("../../src/config/redis.config.js");

let app: ReturnType<typeof createApp>;

beforeAll(async () => {
    await connectDB();
    await connectRedis();
    app = createApp(createRateLimiters());
});

beforeEach(async () => {
    // clear all collections so every test starts empty
    const collections = await mongoose.connection.db!.collections();

    if (!collections) return;
    for (const collection of collections) {
        await collection.deleteMany({});
    }
});

afterAll(async () => {
    await disconnectRedis();
    await bullmqRedis.quit();
    await disconnectDB();
});

describe("POST /api/v1/auth/register", () => {
    it("creates a user and returns 201", async () => {
        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "test@example.com",
                phone: "+9779840042983",
                password: "Kishor@123"
            });

        console.log(response.status, response.body);
        expect(response.status).toBe(201);
    })
})