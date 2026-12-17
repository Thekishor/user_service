import { describe, expect, it } from "@jest/globals";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { normalizePhone } from "../../src/utils/phone.utils.js";

describe("phone debug", () => {
    it("library directly", () => {
        const p = parsePhoneNumberFromString("+9779840042983");
        expect(p?.isValid()).toBe(true);
        expect(p?.country).toBe("NP");
        expect(p?.number).toBe("+9779840042983");
        expect(p?.number).not.toBe("+9779840042981");
    });

    it("your function", () => {
        expect(normalizePhone("9840042983")).not.toBe("+9779840042981");
    });
});