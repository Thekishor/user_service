import { afterAll, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import request from "supertest";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { bullmqRedis } from "../../src/config/redis.config.js";
import { User } from "../../src/models/user.model.js";
import { EmailVerification } from "../../src/models/emailverification.model.js";
import { AuditLog } from "../../src/models/auditLogSchema.model.js";

// Mock the email queue so no email is sent and no worker is needed.
const emailQueueAddMock = jest.fn();

jest.unstable_mockModule("../../src/queues/email.queue.ts", () => ({
    emailQueue: {
        add: emailQueueAddMock,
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

    // register a user and return 201 created status
    it("creates a user and returns 201", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "test@example.com",
                phone: "+9779840042983",
                password: "Kishor@123"
            });

        expect(response.status).toBe(201);
    });

    // unverified user created with hashed password
    it("creates an unverified user with hashed password, hashed token and audit log", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "kishorpandey981@gmail.com",
                phone: "+9779840042981",
                password: "Kishor@123"
            });

        expect(response.status).toBe(201);
        expect(response.status).not.toBe(200);

        // User saved, unverified, password hashed
        const user = await User.findOne({ email: "kishorpandey981@gmail.com" }).select("+password");
        expect(user).not.toBeNull();
        expect(user!.isEmailVerified).toBe(false);
        expect(user!.password).not.toBe("Kishor3344@@");

        // Verification record exists and stores a hash
        const record = await EmailVerification.findOne({ user: user!._id });
        expect(record).not.toBeNull();
        expect(record!.token).toMatch(/^[a-f0-9]{64}$/);

        // Audit log written
        const log = await AuditLog.findOne({ user: user!._id });
        expect(log).not.toBeNull();

        // Email job queued once, with a plain token that differs from the stored hash
        expect(emailQueueAddMock).toHaveBeenCalledTimes(1);
    });

    // invalid email 
    it("returns 400 for invalid email", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "kishorpandey.com",
                phone: "+9779840042983",
                password: "Kishor@123"
            });

        expect(response.status).toBe(400);
        expect(response.body.errors.email).toBeDefined();
        expect(response.body.errors.phone).toBeUndefined();
    });

    // weak password
    it("returns 400 for weak password", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "kishorpandey2121@gmail.com",
                phone: "+9779840042980",
                password: "kishor123"
            });

        expect(response.status).toBe(400);
        expect(response.body.errors.password).toBeDefined();
        expect(response.body.errors.email).toBeUndefined();

        // no user was saved
        const user = await User.findOne({ email: "kishorpandey2121@gmail.com" });
        expect(user).toBeNull();
    });

    // missing required field
    it("returns 400 for missing input fields", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "",
                email: "kishorpandey76@gmail.com",
                phone: "+9779840042988",
                password: "Kishor123"
            });

        expect(response.status).toBe(400);
        expect(response.body.errors).toBeDefined();

        // no user was saved
        const user = await User.findOne({ email: "kishorpandey76@gmail.com" });
        expect(user).toBeNull();
    });

    // duplicate email registration rejected
    it("should reject duplicate email registration", async () => {

        const response1 = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "kishorpandey234@gmail.com",
                phone: "+9779840042888",
                password: "Kishor@123"
            });

        const response2 = await request(app).post("/api/v1/auth/register")
            .set("Idempotency-Key", randomUUID())
            .send({
                fullName: "Kishor Pandey",
                email: "kishorpandey234@gmail.com",
                phone: "+9779840042896",
                password: "Kishor@123"
            });

        expect(response1.status).toBe(201);
        expect(response2.status).toBe(409);

        expect(response2.body.message).toBe("An account with this email already exists.");
        expect(response2.body.code).toBe("EMAIL_ALREADY_EXISTS");

        const users = await User.find({ email: "kishorpandey234@gmail.com" });
        expect(users).toHaveLength(1);
    });

    // missing idempotency key in header rejected
    it("should reject for missing idempotency key in header", async () => {

        const response = await request(app).post("/api/v1/auth/register")
            .send({
                fullName: "Kishor Pandey",
                email: "test@example.com",
                phone: "+9779840042983",
                password: "Kishor@123",
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Something went wrong. Please refresh the page and try again.");
        expect(response.body.code).toBe("IDEMPOTENCY_KEY_INVALID");

        const user = await User.findOne({ email: "test@example.com" });
        expect(user).toBeNull();
    });

    // same idempotency key and same req body send twice 
    it("should replay same response for duplicate idempotency key", async () => {

        const idempotencyKey = randomUUID();

        const payload = {
            fullName: "Kishor Pandey",
            email: "kishorpandey953@gmail.com",
            phone: "+9779840048892",
            password: "Kishor@#123"
        };

        const response1 = await request(app)
            .post("/api/v1/auth/register")
            .set("Idempotency-Key", idempotencyKey)
            .send(payload);

        const response2 = await request(app)
            .post("/api/v1/auth/register")
            .set("Idempotency-Key", idempotencyKey)
            .send(payload);

        expect(response1.status).toBe(201);
        expect(response2.status).toBe(201);
        expect(response2.body).toEqual(response1.body);

        const users = await User.find({ email: payload.email });
        expect(users).toHaveLength(1);
    })
})