import dotenv from "dotenv";

dotenv.config({
    path: ".env.test",
    override: true,
});

if (process.env.NODE_ENV !== "test") {
    throw new Error("Integration tests must run with NODE_ENV=test");
}

const isLocal = (url: string) =>
    url.includes("127.0.0.1") || url.includes("localhost");

if (
    !isLocal(process.env.MONGO_URI ?? "") ||
    !isLocal(process.env.REDIS_URL ?? "")
) {
    throw new Error("Tests must use local Mongo and Redis.");
}