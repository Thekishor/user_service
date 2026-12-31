import mongoose from "mongoose";
import { AuditLog, AuditMetadata } from "../models/auditLogSchema.model.js";
import { EmailVerification } from "../models/emailverification.model.js";
import { PasswordReset } from "../models/passwordreset.model.js";
import { Session } from "../models/session.model.js";
import { User } from "../models/user.model.js";
import { getIO } from "../socket/socket.js";
import { AppError } from "../utils/AppError.js";
import { AUDIT_ACTION, AUDIT_RESOURCE } from "../utils/enum.values.js";
import { redisOperation } from "../utils/redis.operation.js";

export const getUsersService = async (
    adminId: string,
    metadata: AuditMetadata,
    skip: number,
    limit: number,
    search: string,
    orderBy: Record<string, 1 | -1>
) => {

    // getting data from Redis
    const key = `users:all:${adminId}:${skip}:${limit}:${search}:${JSON.stringify(orderBy)}`;
    const cached = await redisOperation.get(key);

    if (cached) {
        return JSON.parse(cached);
    }

    const filter = {
        role: "user" as const,
        ...(search && {
            $or: [
                { fullName: { $regex: search, $options: "i" } },
                { email: { $regex: search, $options: "i" } },
                { phone: { $regex: search, $options: "i" } },
            ]
        })
    };

    // getting all users with total and status counts
    const [allUsers, totalUsers, validUsers, invalidUsers, unverifiedUsers] = await Promise.all([
        User.find(
            filter,
            {
                fullName: 1,
                email: 1,
                phone: 1,
                role: 1,
                isEmailVerified: 1,
                isAccountActive: 1,
                createdAt: 1
            }
        )
            .sort(orderBy)
            .skip(skip)
            .limit(limit),
        User.countDocuments(filter),
        User.countDocuments({ role: "user", isAccountActive: true }),
        User.countDocuments({ role: "user", isAccountActive: false }),
        User.countDocuments({ role: "user", isEmailVerified: false }),
    ]);

    if (!allUsers || allUsers.length === 0) {
        return {
            users: [],
            totalUsers,
            activeUsers: validUsers,
            inactiveUsers: invalidUsers,
            unverifiedUsers,
        };
    }

    const users = allUsers.map(user => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isAccountActive: user.isAccountActive,
        createdAt: user.createdAt
    }));

    await AuditLog.create({
        action: AUDIT_ACTION.GET_USERS,
        user: adminId,
        resource: AUDIT_RESOURCE.USER,
        resourceId: adminId,
        ip: metadata.ipAddress,
        userAgent: metadata.userAgent
    });

    const activeUsers = validUsers;
    const inactiveUsers = invalidUsers;

    //set data in Redis
    await redisOperation.setEx(
        key,
        600,
        JSON.stringify({
            users,
            totalUsers,
            activeUsers,
            inactiveUsers,
            unverifiedUsers,
        })
    );

    return {
        users,
        totalUsers,
        activeUsers,
        inactiveUsers,
        unverifiedUsers,
    }
};

export const deleteUser = async (userId: string, adminId: string) => {

    const session = await mongoose.startSession();

    try {

        await session.withTransaction(async () => {

            const user = await User.findById(userId).session(session);

            if (!user) {
                throw new AppError("User not found", 404, "USER_NOT_FOUND");
            };

            await AuditLog.deleteMany({ user: userId }).session(session);
            await EmailVerification.deleteOne({ user: userId }).session(session);
            await PasswordReset.deleteOne({ user: userId }).session(session);
            await Session.deleteMany({ user: userId }).session(session);
            await User.deleteOne({ _id: userId }).session(session);
        });

        // Invalidate Redis cache after successful transaction
        const key = `users:all:*`;
        await redisOperation.delByPattern(key);

        // Notify all admins about the change in users
        const io = getIO();
        io.to("admins").emit("users:changed");

    } finally {
        await session.endSession();
    }

}