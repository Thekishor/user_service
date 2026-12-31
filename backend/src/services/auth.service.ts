import mongoose from "mongoose";
import { env } from "../config/env.js";
import { AuditLog, AuditMetadata } from "../models/auditLogSchema.model.js";
import { EmailVerification } from "../models/emailverification.model.js";
import { PasswordReset } from "../models/passwordreset.model.js";
import { Session } from "../models/session.model.js";
import { User } from "../models/user.model.js";
import { ChangePasswordDto, LoginDto, ProfileSchemaDto, RegisterDto, ResetPasswordDto } from "../schema/model.schema.js";
import { getIO } from "../socket/socket.js";
import { IUser } from "../types/express.js";
import { AppError } from "../utils/AppError.js";
import { AUDIT_ACTION, AUDIT_RESOURCE } from "../utils/enum.values.js";
import { comparePassword, hashPassword, hashToken } from "../utils/hash.js";
import { createAccessToken, createRefreshToken, verifyJwtToken } from "../utils/jwt.tokens.js";
import { isUserLockedOut, loginFailed, loginSuccess } from "../utils/loginFailed.attempts.js";
import { normalizePhone } from "../utils/phone.utils.js";
import { redisOperation } from "../utils/redis.operation.js";
import { sendResetPasswordEmail, sendVerificationEmail } from "./email.service.js";
import { fileService } from "./file.service.js";

export const register = async (data: RegisterDto, metadata: AuditMetadata) => {

    const { fullName, phone, email, password } = data;

    const normalizedPhone = normalizePhone(phone);

    if (!normalizedPhone) {
        throw new AppError("Invalid phone number", 400, "INVALID_PHONE_NUMBER");
    }

    const existingUser = await User.findOne({
        $or: [
            { email },
            { phone: normalizedPhone }
        ]
    });

    if (existingUser) {

        if (existingUser.email === email) {
            throw new AppError(
                "An account with this email already exists.",
                409,
                "EMAIL_ALREADY_EXISTS"
            );
        }

        if (existingUser.phone === phone) {
            throw new AppError(
                "An account with this phone number already exists.",
                409,
                "PHONE_ALREADY_EXISTS"
            );
        }
    }

    const passwordHash = await hashPassword(password);

    const session = await mongoose.startSession();
    let createdUser: IUser | undefined;

    try {

        await session.withTransaction(async () => {

            [createdUser] = await User.create([{
                fullName,
                phone: normalizedPhone,
                email,
                password: passwordHash
            }], { session });

            await AuditLog.create([{
                action: AUDIT_ACTION.REGISTER,
                user: createdUser._id,
                resource: AUDIT_RESOURCE.USER,
                resourceId: createdUser._id,
                ip: metadata.ipAddress,
                userAgent: metadata.userAgent
            }], { session });
        });

    } finally {
        await session.endSession();
    }

    if (!createdUser) {
        throw new AppError("Something went wrong during registration", 500, "REGISTRATION_FAILED");
    }

    // Send email only after the transaction succeeds
    await sendVerificationEmail(createdUser);

    //delete cached data 
    const key = `users:all:*`;
    await redisOperation.delByPattern(key);

    // Notify all admins about the change in users
    const io = getIO();
    io.to("admins").emit("users:changed");

    return {
        user: mapUserToUserResponse(createdUser)
    };

}

export const verifyEmail =
    async (token: string, metadata: AuditMetadata) => {

        const hashedToken = hashToken(token);

        const emailVerificationToken = await EmailVerification.findOne({
            token: hashedToken,
            expiresAt: { $gt: new Date() },
        });

        if (!emailVerificationToken) {
            throw new AppError("Invalid or expired verification link", 400, "INVALID_TOKEN");
        }

        const user = await User.findById(emailVerificationToken.user);

        if (!user) {
            throw new AppError("User not found", 404, "USER_NOT_FOUND");
        }

        if (user.isEmailVerified) {
            throw new AppError("Email already verified. Please login to your account.", 409, "EMAIL_ALREADY_VERIFIED");
        }

        if (emailVerificationToken.expiresAt <= new Date()) {

            await EmailVerification.deleteOne({
                token: hashedToken,
                user: user._id
            });

            await sendVerificationEmail(user);

            throw new AppError(
                "Your verification link has expired. A new verification email has been sent to your registered email address.",
                400,
                "LINK_EXPIRED"
            );
        }

        user.isEmailVerified = true;
        user.isAccountActive = true;

        const updatedUser = await user.save();

        await EmailVerification.deleteOne({
            token: hashedToken,
        })

        await AuditLog.create({
            action: AUDIT_ACTION.EMAIL_VERIFIED,
            user: updatedUser._id,
            resource: AUDIT_RESOURCE.USER,
            resourceId: updatedUser._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent
        });

        //delete cached data 
        const key = `users:all:*`;
        await redisOperation.delByPattern(key);

        // Notify all admins about the change in users
        const io = getIO();
        io.to("admins").emit("users:changed");

        return {
            user: mapUserToUserResponse(updatedUser)
        };
    }

export const login =
    async (data: LoginDto, metadata: AuditMetadata) => {

        const { identifier, password } = data;

        const normalizedPhone = normalizePhone(identifier);
        const normalizedEmail = identifier.toLowerCase();

        const isEmail = identifier.includes("@");

        let userId: string | null = null;

        if (isEmail) {
            userId = await redisOperation.get(`user:login:email:${normalizedEmail}`);
        } else if (normalizedPhone) {
            userId = await redisOperation.get(`user:login:phone:${normalizedPhone}`);
        }

        if (userId) {
            await isUserLockedOut(userId);
        }

        const user = await User.findOne({
            $or: [
                { email: identifier },
                ...(normalizedPhone ? [{ phone: normalizedPhone }] : []),
            ],
        });

        if (!user) {
            throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
        }

        if (!user.isEmailVerified) {
            throw new AppError(
                "Please verify your email address to activate your account",
                403,
                "EMAIL_NOT_VERIFIED"
            );
        }

        if (!user.isAccountActive) {
            throw new AppError(
                "Your account is inactive, please contact admin to activate your account",
                403,
                "ACCOUNT_INACTIVE"
            );
        }

        const isValidPassword = await comparePassword(password, user.password);

        if (!isValidPassword) {

            // store both identifiers → userId
            await redisOperation.setEx(
                `user:login:email:${user.email}`,
                86400,
                user._id.toString(),
            );

            await redisOperation.setEx(
                `user:login:phone:${user.phone}`,
                86400,
                user._id.toString(),
            );

            //login failed attempts
            await loginFailed(user._id.toString());

            throw new AppError(
                "Invalid credentials",
                401,
                "INVALID_CREDENTIALS"
            );
        }

        //del from redis after login success
        await loginSuccess(user._id.toString(), user.email, user.phone);

        const session = new Session({
            user: user._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent
        });

        const accessToken = createAccessToken(
            user._id.toString(),
            user.role,
            user.tokenVersion
        );

        const refreshToken = createRefreshToken(
            user._id.toString(),
            session._id.toString(),
        );

        session.refreshTokenHash = hashToken(refreshToken);

        await session.save();

        await AuditLog.create({
            action: AUDIT_ACTION.LOGIN,
            user: user._id,
            resource: AUDIT_RESOURCE.USER,
            resourceId: user._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent
        });

        return {
            accessToken,
            refreshToken,
            user: mapUserToUserResponse(user)
        };

    }

export const refreshToken =
    async (token: string) => {

        const payload = verifyJwtToken(token, env.JWT_REFRESH_SECRET);

        const refreshTokenHash = hashToken(token);

        const session = await Session.findOne({
            _id: payload.sid,
            refreshTokenHash,
            user: payload.sub,
            revoked: false
        });

        if (!session) {
            throw new AppError("Invalid session. Please log in again.", 401, "INVALID_SESSION");
        }

        const user = await User.findById(payload.sub);

        if (!user?.isAccountActive) {

            await Session.updateOne({
                user: payload.sub,
                refreshTokenHash
            }, {
                $set: {
                    revoked: true,
                    revokedAt: new Date(),
                }
            });

            throw new AppError(
                "Your account is no longer available. Please log in again.",
                401,
                "ACCOUNT_INACTIVE"
            );
        }

        const newAccessToken = createAccessToken(
            user._id.toString(),
            user.role,
            user.tokenVersion
        );

        const newRefreshToken = createRefreshToken(
            user._id.toString(),
            session._id.toString()
        );

        session.refreshTokenHash = hashToken(newRefreshToken);
        await session.save();

        return {
            newAccessToken,
            newRefreshToken,
            user: mapUserToUserResponse(user)
        };
    }

export const logout =
    async (token: string, metadata: AuditMetadata) => {

        const payload = verifyJwtToken(token, env.JWT_REFRESH_SECRET);

        const refreshTokenHash = hashToken(token);

        const session = await Session.findOne({
            _id: payload.sid,
            refreshTokenHash,
            user: payload.sub,
            revoked: false
        });

        if (!session) {
            throw new AppError("Invalid session", 401, "INVALID_SESSION");
        }

        await Session.deleteOne({
            _id: payload.sid,
            user: payload.sub,
        });

        await AuditLog.create({
            action: AUDIT_ACTION.LOGOUT,
            user: payload.sub,
            resource: AUDIT_RESOURCE.USER,
            resourceId: payload.sub,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent
        });

    }

export const logoutAll = async (userId: string, metadata: AuditMetadata) => {

    await Session.deleteMany({
        user: userId
    });

    await User.updateOne({
        _id: userId,
    }, {
        $inc: {
            tokenVersion: 1
        },
    });

    // socket events to notify all connected devices
    const io = getIO();
    io.to(`user:${userId}`).emit("logout:all");

    await AuditLog.create({
        action: AUDIT_ACTION.LOGOUT_ALL,
        user: userId,
        resource: AUDIT_RESOURCE.USER,
        resourceId: userId,
        ip: metadata.ipAddress,
        userAgent: metadata.userAgent,
    });

}

export const forgotPassword =
    async (email: string, metadata: AuditMetadata) => {

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({
            email: normalizedEmail,
        });

        if (!user) {
            return;
        }

        if (!user.isEmailVerified) {
            throw new AppError(
                "Please verify your email address to activate your account",
                403,
                "EMAIL_NOT_VERIFIED"
            );
        }

        if (!user.isAccountActive) {
            throw new AppError(
                "Your account is inactive, please contact admin to activate your account",
                403,
                "ACCOUNT_INACTIVE"
            );
        }

        const existingToken = await PasswordReset.findOne({
            user: user._id,
        });

        if (existingToken && existingToken.expiresAt > new Date()) {
            throw new AppError(
                "You already have an active reset password link. Please check your email to reset your password.",
                400,
                "RESET_PASSWORD_LINK_ALREADY_EXISTS",
            );
        } else {
            await PasswordReset.deleteMany({
                user: user._id,
            });
        }

        await sendResetPasswordEmail(user);

        const userKey = `LOGIN_ATTEMPTS:${user._id}`;
        await redisOperation.del(userKey);

        await AuditLog.create({
            action: AUDIT_ACTION.FORGOT_PASSWORD,
            user: user._id,
            resource: AUDIT_RESOURCE.USER,
            resourceId: user._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent,
        });

    }

export const resetPassword =
    async (token: string, data: ResetPasswordDto, metadata: AuditMetadata) => {

        const tokenHash = hashToken(token);

        const passwordResetToken = await PasswordReset.findOne({
            token: tokenHash
        });

        if (!passwordResetToken) {
            throw new AppError(
                "Invalid or expired reset password link",
                400,
                "INVALID_OR_EXPIRED_RESET_PASSWORD_LINK"
            );
        }

        const user = await User.findById(passwordResetToken.user);

        if (!user) {
            throw new AppError("User not found", 404, "USER_NOT_FOUND");
        }

        if (!user.isAccountActive) {
            throw new AppError(
                "Your account is inactive, please contact admin to activate your account",
                403,
                "ACCOUNT_INACTIVE"
            );
        }

        if (passwordResetToken.expiresAt <= new Date()) {

            await PasswordReset.deleteOne({
                _id: passwordResetToken._id,
            });

            throw new AppError(
                "Your reset password link has expired. Please request a new password reset link.",
                400,
                "EXPIRED_RESET_PASSWORD_LINK"
            );
        }

        const isPasswordValid = await comparePassword(data.newPassword, user.password);

        if (isPasswordValid) {
            throw new AppError("New password cannot be same as your old password", 400, "PASSWORD_ALREADY_USED");
        }

        user.password = await hashPassword(data.newPassword);
        await user.save();

        await PasswordReset.deleteOne({
            token: tokenHash,
        });

        await Session.updateMany({
            user: user._id,
            revoked: false,
        }, {
            $set: {
                revoked: true,
                revokedAt: new Date(),
            }
        });

        // socket io to send events
        const io = getIO();
        io.to(`user:${user._id}`).emit("password:reset");

        await AuditLog.create({
            action: AUDIT_ACTION.RESET_PASSWORD,
            user: user._id,
            resource: AUDIT_RESOURCE.USER,
            resourceId: user._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent,
        });

    }

export const changePassword =
    async (userId: string, data: ChangePasswordDto, metadata: AuditMetadata) => {
        const { oldPassword, newPassword } = data;

        const user = await User.findById(userId);

        if (!user) {
            throw new AppError("User not found", 404, "USER_NOT_FOUND");
        }

        const isPasswordSame = await comparePassword(oldPassword, user.password);

        if (!isPasswordSame) {
            throw new AppError("Invalid old password", 400, "INVALID_OLD_PASSWORD");
        }

        if (newPassword === oldPassword) {
            throw new AppError(
                "New password cannot be same as old password",
                400,
                "PASSWORD_ALREADY_USED"
            );
        }

        user.password = await hashPassword(newPassword);
        await user.save();

        await Session.updateMany({
            user: userId,
            revoked: false,
        }, {
            $set: {
                revoked: true,
                revokedAt: new Date(),
            }
        });

        // Notify all connected devices
        const io = getIO();
        io.to(`user:${userId}`).emit("password:changed");

        await AuditLog.create({
            action: AUDIT_ACTION.PASSWORD_CHANGED,
            user: userId,
            resource: AUDIT_RESOURCE.USER,
            resourceId: userId,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent,
        });

    }

export const profileUpdate =
    async (data: ProfileSchemaDto, file: Express.Multer.File, userInfo: IUser, metadata: AuditMetadata) => {
        const { fullName, } = data;

        const userImagePublicId = userInfo.imagePublicId ?? null;

        const { imageUrl, imagePublicId } = await fileService(file, userImagePublicId);

        const updatedUser = await User.findByIdAndUpdate(
            userInfo._id,
            {
                $set: {
                    fullName,
                    imageUrl,
                    imagePublicId
                }
            },
            { new: true }
        );

        if (!updatedUser) {
            throw new AppError("User not found", 404, "USER_NOT_FOUND");
        }

        await AuditLog.create({
            action: AUDIT_ACTION.PROFILE_UPDATED,
            user: userInfo._id,
            resource: AUDIT_RESOURCE.USER,
            resourceId: userInfo._id,
            ip: metadata.ipAddress,
            userAgent: metadata.userAgent,
        });

        //delete cached data 
        const key = `users:all:*`;
        await redisOperation.delByPattern(key);

        const userResponse = mapUserToUserResponse(updatedUser);

        // Notify all admins and the user's connected devices
        const io = getIO();
        io.to("admins").emit("users:changed");
        io.to(`user:${userInfo._id}`).emit("profile:updated", userResponse);

        return {
            user: userResponse,
        };
    }


export function mapUserToUserResponse(user: IUser) {
    return {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isAccountActive: user.isAccountActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        imageUrl: user.imageUrl ?? null,
    }
}
