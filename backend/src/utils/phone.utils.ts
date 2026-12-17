import { parsePhoneNumberFromString } from "libphonenumber-js/max";

export const normalizePhone = (phone: unknown): string | null => {
    if (typeof phone !== "string") {
        return null;
    }

    const trimmed = phone.trim();
    if (!trimmed) {
        return null;
    }

    try {
        const parsed = parsePhoneNumberFromString(trimmed);
        if (!parsed?.isValid()) {
            return null;
        }
        return parsed.number;
    } catch {
        return null;
    }
};

export const isValidPhone = (phone: unknown): boolean => {
    return normalizePhone(phone) !== null;
};