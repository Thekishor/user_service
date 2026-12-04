import z from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";

export const registerSchema = z.object({
    fullName: z.string().trim().min(1, "Full name is required").min(3, "Full name must be at least 3 characters"),
    email: z.email(),
    phone: z.string()
        .trim()
        .min(1, "Mobile number is required")
        .refine(isValidPhoneNumber, "Please enter a valid phone number"),
    password: z.string().min(1, "Password is required")
        .min(8, "Password must be at least 8 characters")
        .max(20, "Password must not exceed 20 characters"),
});