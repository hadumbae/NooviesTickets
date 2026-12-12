import {describe, expect, it, vi} from "vitest";
import type {Response} from "express";
import {DateTime} from "luxon";
import {sendAuthSessionResponse} from "@/domains/authentication/_feat/auth-session/sendAuthSessionResponse";
import {AuthSessionSchema} from "@noovies-tickets/common";
import {mockUsers} from "@/domains/authentication/_validation/MockUsers";
import {AuthUserSchema, type AuthUser} from "@/domains/authentication/_validation/AuthUserSchema";

function createMockResponse() {
    const res = {
        status: vi.fn(),
        cookie: vi.fn(),
        json: vi.fn(),
    };

    res.status.mockReturnValue(res);
    res.cookie.mockReturnValue(res);
    res.json.mockReturnValue(res);

    return res;
}

describe("sendAuthSessionResponse", () => {
    const user = mockUsers.adminUser as AuthUser;

    it("returns the user with UTC session timing that passes the user and session schemas", () => {
        const res = createMockResponse();
        const before = DateTime.utc();

        sendAuthSessionResponse({res: res as unknown as Response, user, authHash: "hash", issuedToken: "token"});

        expect(res.status).toHaveBeenCalledWith(200);
        const payload = res.json.mock.calls[0][0];

        expect(AuthUserSchema.safeParse(payload.user).success).toBe(true);
        expect(AuthSessionSchema.safeParse(payload).success).toBe(true);
        expect(payload.user.email).toBe(user.email);
        expect(DateTime.fromISO(payload.refreshBy) > before).toBe(true);
        expect(DateTime.fromISO(payload.expiresAt) > before).toBe(true);
    });

    it("sets only the httpOnly auth cookies", () => {
        const res = createMockResponse();

        sendAuthSessionResponse({res: res as unknown as Response, user, authHash: "hash", issuedToken: "token"});

        const cookies = res.cookie.mock.calls.map(([name, , options]) => ({name, httpOnly: options.httpOnly}));
        expect(cookies).toEqual([
            {name: "authToken", httpOnly: true},
            {name: "refreshToken", httpOnly: true},
        ]);
    });

    it("throws instead of sending an invalid user", () => {
        const res = createMockResponse();
        const invalidUser = {...user, roles: []} as unknown as AuthUser;

        expect(() => sendAuthSessionResponse({
            res: res as unknown as Response,
            user: invalidUser,
            authHash: "hash",
            issuedToken: "token",
        })).toThrow("Unable to generate session");
        expect(res.json).not.toHaveBeenCalled();
    });
});
