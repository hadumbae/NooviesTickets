import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose from "mongoose";
import {DateTime} from "luxon";
import crypto from "crypto";
import {UserModel} from "@/domains/users";
import {RefreshTokenModel} from "@/domains/authentication";
import {mockUsers} from "@/domains/authentication/_validation/MockUsers";
import {createRefreshTokenHash} from "@/domains/authentication/_feat/manage-refresh-tokens/createRefreshTokenHash";
import {revokeUserRefreshTokens} from "@/domains/authentication/_feat/manage-refresh-tokens/revokeUserRefreshTokens";
import {validateStaleToken} from "@/domains/authentication/_feat/manage-refresh-tokens/validateStaleToken";

describe("revokeUserRefreshTokens", () => {
    let mongoServer: MongoMemoryServer;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    beforeEach(async () => {
        await UserModel.deleteMany({});
        await RefreshTokenModel.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it("revokes every token and closes the reuse grace window (logout)", async () => {
        const user = await UserModel.create({...mockUsers.clientUser, password: "abc123abc123abc123abc"});
        const {rawToken, tokenHash} = createRefreshTokenHash();
        await RefreshTokenModel.create({
            tokenHash,
            user: user._id,
            expiresAt: DateTime.now().plus({days: 30}).toJSDate(),
            family: crypto.randomUUID(),
            revoked: true,
            rotatedAt: new Date(),
        });

        await revokeUserRefreshTokens({userId: user._id});

        const tokens = await RefreshTokenModel.find({user: user._id});
        expect(tokens.every((token) => token.revoked && token.rotatedAt === undefined)).toBe(true);

        // A token rotated seconds before logout must not be refreshable afterwards.
        await expect(validateStaleToken({token: rawToken})).rejects.toMatchObject({status: 403});
    });
});
