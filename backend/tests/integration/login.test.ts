import { afterAll, beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { clearData, setupApp, teardown, type TestApp } from "../helpers/test-app.js";
import { createVerifiedUser, loginAs } from "../helpers/users.js";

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
        const { user, password } = await createVerifiedUser();

        const response = await loginAs(app, user.email, password);

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
        expect(JSON.stringify(response.body)).not.toContain("password");

        // refresh token
        const cookies = response.headers["set-cookie"] as unknown as string[];
        const refreshCookie = cookies.find((c) => c.startsWith("refreshToken="));
        expect(refreshCookie).toBeDefined();
        expect(refreshCookie).toContain("HttpOnly");
    });

    it("returns 200 for valid credentials using phone number", async () => {
        const { user, password } = await createVerifiedUser();

        const response = await loginAs(app, user.phone, password);

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
    });

    it("returns 401 for a wrong password", async () => {
        const { user } = await createVerifiedUser();

        const response = await loginAs(app, user.email, "WrongPass@999");

        expect(response.statusCode).toBe(401);
        expect(response.headers["set-cookie"]).toBeUndefined();
        expect(response.body.code).toBe("INVALID_CREDENTIALS");
        expect(response.body.token).not.toBeDefined();
    });

    it("returns 401 for an unknown email", async () => {
        const { password } = await createVerifiedUser();

        const response = await loginAs(app, "testuser123@gmail.com", password);

        expect(response.statusCode).toBe(401);
        expect(response.headers["set-cookie"]).toBeUndefined();
        expect(response.body.code).toBe("INVALID_CREDENTIALS");
        expect(response.body.token).not.toBeDefined();
    });

    it("returns 400 for missing inputs", async () => {
        const response = await loginAs(app, "", "");

        expect(response.statusCode).toBe(400);
        expect(response.body.code).toBe("VALIDATION_ERROR");
        expect(response.body.errors.identifier).toBeDefined();
        expect(response.body.errors.password).toBeDefined();
    });

    it("returns 403 for an unverified user", async () => {
        const { user, password } = await createVerifiedUser({ isEmailVerified: false });

        const response = await loginAs(app, user.email, password);

        expect(response.statusCode).toBe(403);
        expect(response.body.code).toBe("EMAIL_NOT_VERIFIED");
        expect(response.headers["set-cookie"]).toBeUndefined();
        expect(response.body.token).not.toBeDefined();
    });

    it("returns 403 for an inactive user", async () => {
        const { user, password } = await createVerifiedUser({ isAccountActive: false });

        const response = await loginAs(app, user.email, password);

        expect(response.statusCode).toBe(403);
        expect(response.headers["set-cookie"]).toBeUndefined();
        expect(response.body.code).toBe("ACCOUNT_INACTIVE");
        expect(response.body.token).toBeUndefined();
    });

    it("locks the account after 5 wrong attempts", async () => {
        const { user, password } = await createVerifiedUser();

        for (let i = 0; i < 5; i++) {
            const response = await loginAs(app, user.email, "WrongPass@999");
            expect(response.statusCode).toBe(401);
            expect(response.headers["set-cookie"]).toBeUndefined();
        }

        const locked = await loginAs(app, user.email, password);
        expect(locked.statusCode).toBe(429);
        expect(locked.body.code).toBe("TOO_MANY_FAILED_ATTEMPTS");
        expect(locked.body.token).toBeUndefined();
    });

    it("locks the account when failures are split between email and phone", async () => {
        const { user, password } = await createVerifiedUser();

        for (let i = 0; i < 3; i++) await loginAs(app, user.email, "WrongPass@999");
        for (let i = 0; i < 2; i++) await loginAs(app, user.phone, "WrongPass@999");

        const byEmail = await loginAs(app, user.email, password);
        const byPhone = await loginAs(app, user.phone, password);

        expect(byEmail.statusCode).toBe(429);
        expect(byEmail.body.code).toBe("TOO_MANY_FAILED_ATTEMPTS");
        expect(byPhone.statusCode).toBe(429);
        expect(byPhone.body.code).toBe("TOO_MANY_FAILED_ATTEMPTS");
    });

    it("returns 200 for another user when a different account is locked", async () => {
        const { user } = await createVerifiedUser();

        for (let i = 0; i < 5; i++) {
            const response = await loginAs(app, user.email, "WrongPass@999");
            expect(response.statusCode).toBe(401);
        }

        const locked = await loginAs(app, user.email, "WrongPass@999");
        expect(locked.statusCode).toBe(429);
        expect(locked.body.code).toBe("TOO_MANY_FAILED_ATTEMPTS");

        // create new user and login
        const { user: newUser, password } = await createVerifiedUser({
            email: "kishorpandey2121@gmail.com",
            phone: "+9779840042982"
        });

        const response = await loginAs(app, newUser.email, password);

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();
    });
});