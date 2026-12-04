import { parsePhoneNumberFromString } from "libphonenumber-js";

export const normalizePhone = (phone: string): string | null => {
    const parsed = parsePhoneNumberFromString(phone.trim());

    if (!parsed?.isValid()) {
        return null;
    }

    return parsed.number;
};

export const isValidPhone = (phone: string): boolean => {
    return normalizePhone(phone) !== null;
};