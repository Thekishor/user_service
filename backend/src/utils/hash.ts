import bcrypt from 'bcrypt';
import * as crypto from "node:crypto";
import { env } from "../config/env.js";

export async function hashPassword(password: string) {
    const SALT_ROUNDS = env.NODE_ENV === "test" ? 2 : 14;
    return await bcrypt.hash(password, SALT_ROUNDS);
}

export function hashToken(token: string) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

export async function comparePassword(password: string, hash: string) {
    return await bcrypt.compare(password, hash);
}