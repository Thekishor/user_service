import mongoose, { model } from 'mongoose';

const passwordResetModel = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    token: {
        type: String,
        required: true,
    },
    expiresAt: {
        type: Date,
        required: true,
        index: {
            expires: 0
        }
    }
}, {
    timestamps: true,
})

export const PasswordReset = model("PasswordReset", passwordResetModel);