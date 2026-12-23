import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { clearData, setupApp, teardown, type TestApp } from "../helpers/test-app.js";
import { User } from "../../src/models/user.model.js";
import { hashPassword } from "../../src/utils/hash.js";
import request from "supertest";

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

describe("POST /api/v1/auth/login", () => {

    it("returns 200 for valid credentials", async () => {
        const password = "Kishor@123";

        await User.create({
            fullName: "Kishor Pandey",
            email: "kishorpandey981@gmail.com",
            phone: "+9779840042981",
            password: await hashPassword(password),
            isEmailVerified: true,
            isAccountActive: true,
        });

        const response = await request(app)
            .post("/api/v1/auth/login")
            .send({
                identifier: "kishorpandey981@gmail.com",
                password
            });

        expect(response.statusCode).toBe(200);
    });

    it("returns 401 for a wrong password", async () => {

        await User.create({
            fullName: "Kishor Pandey",
            email: "kishorpandey981@gmail.com",
            phone: "+9779840042981",
            password: await hashPassword("Kishor@123"),
            isEmailVerified: true,
            isAccountActive: true,
        });

        const response = await request(app)
            .post("/api/v1/auth/login")
            .send({
                identifier: "kishorpandey981@gmail.com",
                password: "WrongPass@999"
            });

        expect(response.statusCode).toBe(401);
    })
});