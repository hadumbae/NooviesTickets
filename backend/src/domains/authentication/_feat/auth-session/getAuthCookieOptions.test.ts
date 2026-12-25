import {afterEach, beforeEach, describe, expect, it} from "vitest";
import {getAuthCookieOptions} from "@/domains/authentication/_feat/auth-session/getAuthCookieOptions";

describe("getAuthCookieOptions", () => {
    let original: {sameSite?: string; secure?: string};

    beforeEach(() => {
        original = {sameSite: process.env.AUTH_COOKIE_SAME_SITE, secure: process.env.REQUIRE_SECURE_COOKIES};
        process.env.REQUIRE_SECURE_COOKIES = "false";
    });

    afterEach(() => {
        for (const [key, value] of [["AUTH_COOKIE_SAME_SITE", original.sameSite], ["REQUIRE_SECURE_COOKIES", original.secure]] as const) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    });

    it("sends no sameSite attribute when unset, keeping the existing behaviour", () => {
        delete process.env.AUTH_COOKIE_SAME_SITE;

        const options = getAuthCookieOptions();

        expect(options).toEqual({httpOnly: true, secure: false});
        expect(options).not.toHaveProperty("sameSite");
    });

    it("treats an empty value as unset", () => {
        process.env.AUTH_COOKIE_SAME_SITE = "";

        expect(getAuthCookieOptions()).not.toHaveProperty("sameSite");
    });

    it("uses lax with the configured secure flag", () => {
        process.env.AUTH_COOKIE_SAME_SITE = "lax";

        expect(getAuthCookieOptions()).toEqual({httpOnly: true, secure: false, sameSite: "lax"});
    });

    it("forces secure for none, which browsers require", () => {
        process.env.AUTH_COOKIE_SAME_SITE = "none";

        expect(getAuthCookieOptions()).toEqual({httpOnly: true, secure: true, sameSite: "none"});
    });

    it("rejects an unknown value instead of silently ignoring it", () => {
        process.env.AUTH_COOKIE_SAME_SITE = "loose";

        expect(() => getAuthCookieOptions()).toThrow("Invalid environment variables.");
    });
});
