import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { User } from "../../src/models/user.model.js";
import { clearData, setupApp, teardown, type TestApp } from "../helpers/test-app.js";
import { createUnverifiedUser } from "../helpers/users.js";

let app: TestApp;

beforeAll(async () => {
    app = await setupApp();
});

beforeEach(async () => {
    await clearData();
});

afterAll(async () => {
    await teardown();
});

describe("POST /api/v1/auth/verify-email", () => {

    it("returns 200 for valid token", async () => {
        const { user, token } = await createUnverifiedUser();

        const response = await request(app)
            .get("/api/v1/auth/verify-email")
            .query({ token });

        expect(response.status).toBe(200);

        const updated = await User.findById(user._id);
        expect(updated?.isEmailVerified).toBe(true);
        expect(updated?.isAccountActive).toBe(true);
    });

    it("returns 400 for invalid token", async () => {
        const { user } = await createUnverifiedUser();

        const response = await request(app)
            .get("/api/v1/auth/verify-email")
            .query({ token: "invalid-token" });

        expect(response.status).toBe(400);

        const updated = await User.findById(user._id);
        expect(updated?.isEmailVerified).toBe(false);
    });

    it("returns 404 for missing token", async () => {
        const { user } = await createUnverifiedUser();

        const response = await request(app)
            .get("/api/v1/auth/verify-email")
            .query({ token: "" });

        expect(response.status).toBe(404);

        const updated = await User.findById(user._id);
        expect(updated?.isEmailVerified).toBe(false);
    });
})