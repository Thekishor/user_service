import { z } from "zod";

const phoneRegex = /^(97[01456]|98[012456])\d{7}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s])\S{8,20}$/;

const passwordField = z
    .string()
    .superRefine((value, ctx) => {
        if (value.length < 8 || value.length > 20) {
            ctx.addIssue({
                code: "custom",
                message: "Password must be between 8 and 20 characters.",
            });
            return;
        }

        if (!passwordRegex.test(value)) {
            ctx.addIssue({
                code: "custom",
                message: "Password must include an uppercase letter, lowercase letter, number, and special character.",
            });
        }
    });

export const registerSchema = z.object({
    fullName: z.string().min(3, "Full name must be at least 3 characters").max(50, "Full name must be 50 characters or less"),
    email: z.email().trim().toLowerCase(),
    phone: z.string()
        .min(1, "Phone number is required")
        .transform(val => val.trim().replace(/[\s-]/g, ""))
        .refine(val => phoneRegex.test(val), {
            message: "Invalid phone number",
        }),
    password: passwordField
});

export const loginSchema = z.object({
    identifier: z.string()
        .trim()
        .min(1, "Email or phone is required")
        .refine((value) => {
            const email = z.email().safeParse(value.toLowerCase()).success;
            const phone = phoneRegex.test(value);

            return email || phone;
        }, {
            message: "Invalid email or phone number",
        }),
    password: z.string().min(1, "Password is required")
});

export const resetPasswordSchema = z.object({
    newPassword: passwordField,
    confirmPassword: z.string().min(1, "Confirm password is required"),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords does not match",
    path: ["confirmPassword"]
});

export const changePasswordSchema = z.object({
    oldPassword: z.string().min(1, "Password is required"),
    newPassword: passwordField,
    confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Password does not match",
    path: ["confirmPassword"]
})

export const profileSchema = z.object({
    fullName: z.string()
        .min(3, "Full name must be at least 3 characters")
        .max(50, "Full name must be 50 characters or less"),
})

// Create note schema
export const noteSchema = z.object({
    title: z.string().trim().min(1, "Title is required").max(150, "Title cannot exceed 150 characters"),
    content: z.string().trim().min(1, "Content is required"),
    color: z
        .enum([
            "white",
            "yellow",
            "blue",
            "green",
            "pink",
            "purple",
            "orange",
            "red",
            "indigo",
            "teal",
            "cyan",
            "lime",
            "slate",
        ])
        .default("white"),
    tags: z.array(z.string().trim().min(1).max(30)).max(10, "Maximum 10 tags allowed").default([]),
});

// Pagination schema
export const paginationSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(10).default(10),
    search: z.string().trim().default(""),
    sortBy: z.string().default("createdAt"),
    sortOrder: z.enum(["1", "-1"]).default("-1"),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;
export type ProfileSchemaDto = z.infer<typeof profileSchema>;
export type PaginationQuery = z.infer<typeof paginationSchema>;
export type NoteDto = z.infer<typeof noteSchema>;
