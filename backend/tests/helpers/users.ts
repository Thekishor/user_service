import request from "supertest";
import type { TestApp } from "./test-app.js";

// valid data change any field when need to.
export const buildUser = (overrides: Record<string, unknown> = {}) => ({
    fullName: "Kishor Pandey",
    email: "kishorpandey981@gmail.com",
    phone: "+9779840042981",
    password: "Password@123",
    isEmailVerified: true,
    isAccountActive: true,
    ...overrides,
});

// create a verified user directly in the database
export const createVerifiedUser = async (overrides: Record<string, unknown> = {}) => {

    const { User } = await import("../../src/models/user.model.js");
    const { hashPassword } = await import("../../src/utils/hash.js");

    const data = buildUser(overrides);

    const user = await User.create({
        ...data,
        password: await hashPassword(data.password as string),
    });

    return { user, password: data.password as string };
}

// create an unverified user directly in the database
export const createUnverifiedUser = async (
    overrides: Record<string, unknown> = {},
    expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000),
) => {
    const { User } = await import("../../src/models/user.model.js");
    const { EmailVerification } = await import("../../src/models/emailverification.model.js"); // check path
    const { hashPassword } = await import("../../src/utils/hash.js");
    const { generateToken } = await import("../../src/utils/jwt.tokens.js");
    const { hashToken } = await import("../../src/utils/hash.js");

    const data = buildUser(overrides);
    const user = await User.create({
        ...data,
        password: await hashPassword(data.password as string),
        isEmailVerified: false,
        isAccountActive: false,
    });

    const token = generateToken();
    await EmailVerification.create({ user: user._id, token: hashToken(token), expiresAt });

    return { user, token, password: data.password as string };
};

// log in through the real API (for tests that need a logged-in user)
export const loginAs = async (app: TestApp, identifier: string, password: string) => {
    const response = await request(app)
        .post("/api/v1/auth/login")
        .send({
            identifier,
            password
        });

    return response;
}