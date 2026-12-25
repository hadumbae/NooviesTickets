import {afterAll, beforeAll, beforeEach, describe, expect, it} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";
import {UserModel} from "@/domains/users";
import {mockUsers} from "@/domains/authentication/_validation/MockUsers";
import {generateObjectIdPlaceholder} from "@noovies-tickets/common/testing";
import {fetchCurrentUser} from "@/domains/authentication/_feat/current-user/fetchCurrentUser";

const password = "abc123abc123abc123abc";

describe("fetchCurrentUser", () => {
    let mongoServer: MongoMemoryServer;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    beforeEach(async () => {
        await UserModel.deleteMany({});
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    it("returns the active user without the password", async () => {
        const user = await UserModel.create({...mockUsers.clientUser, password});

        const result = await fetchCurrentUser({userID: user._id});

        expect(result).toEqual({...mockUsers.clientUser, _id: user._id});
        expect(result).not.toHaveProperty("password");
    });

    it("rejects an inactive user", async () => {
        const user = await UserModel.create({...mockUsers.inactiveUser, password});

        await expect(fetchCurrentUser({userID: user._id})).rejects.toMatchObject({status: 401});
    });

    it("rejects an unknown user", async () => {
        const userID = Types.ObjectId.createFromHexString(generateObjectIdPlaceholder());

        await expect(fetchCurrentUser({userID})).rejects.toMatchObject({status: 401});
    });
});
