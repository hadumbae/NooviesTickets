import {afterAll, beforeAll, beforeEach, describe, expect, it, vi} from "vitest";
import {MongoMemoryServer} from "mongodb-memory-server";
import mongoose, {Types} from "mongoose";

const {removeCloudinaryImage} = vi.hoisted(() => ({removeCloudinaryImage: vi.fn()}));
vi.mock("@/shared/_feat/manage-cloudinary-images", () => ({removeCloudinaryImage}));

import {PersonModel} from "@/domains/persons/_models/person/Person.model";
import {MovieCreditModel} from "@/domains/movie-credits/_models/credit/MovieCredit.model";

/** Inserts a person straight into the collection (no hooks), with or without an image. */
async function insertPerson(name: string, imageID: string | null) {
    const _id = new Types.ObjectId();
    await PersonModel.collection.insertOne({
        _id,
        name,
        biography: "Placeholder.",
        dob: new Date("1980-01-01"),
        nationality: "GB",
        slug: `${name.toLowerCase()}-${_id.toString().slice(-6)}`,
        profileImage: imageID ? {public_id: imageID} : null,
    });
    await MovieCreditModel.collection.insertOne({person: _id, slug: `credit-${_id.toString()}`});
    return _id;
}

const creditCount = (person: Types.ObjectId) => MovieCreditModel.collection.countDocuments({person});

describe("Person delete hooks", () => {
    let mongoServer: MongoMemoryServer;

    beforeAll(async () => {
        mongoServer = await MongoMemoryServer.create();
        await mongoose.connect(mongoServer.getUri());
    });

    afterAll(async () => {
        await mongoose.disconnect();
        await mongoServer.stop();
    });

    beforeEach(async () => {
        await mongoose.connection.db!.dropDatabase();
        removeCloudinaryImage.mockReset().mockResolvedValue(undefined);
    });

    it("document deleteOne removes the person's credits and profile image", async () => {
        const id = await insertPerson("Maya", "persons/maya");
        const other = await insertPerson("Tomas", "persons/tomas");

        await (await PersonModel.findById(id))!.deleteOne();

        expect(await creditCount(id)).toBe(0);
        expect(await creditCount(other)).toBe(1);
        expect(removeCloudinaryImage).toHaveBeenCalledExactlyOnceWith({public_id: "persons/maya"});
    });

    it("skips Cloudinary when the person has no image", async () => {
        const id = await insertPerson("Aiko", null);

        await (await PersonModel.findById(id))!.deleteOne();

        expect(await creditCount(id)).toBe(0);
        expect(removeCloudinaryImage).not.toHaveBeenCalled();
    });

    it("query deleteMany works with any filter and removes every matched image", async () => {
        const a = await insertPerson("Leo", "persons/leo");
        const b = await insertPerson("Lea", null);
        const c = await insertPerson("Maya", "persons/maya");

        await PersonModel.deleteMany({name: /^Le/});

        expect(await creditCount(a)).toBe(0);
        expect(await creditCount(b)).toBe(0);
        expect(await creditCount(c)).toBe(1);
        expect(removeCloudinaryImage).toHaveBeenCalledExactlyOnceWith({public_id: "persons/leo"});
    });

    it("query deleteOne only touches the first match", async () => {
        const a = await insertPerson("Leo", "persons/leo");
        const b = await insertPerson("Lea", "persons/lea");

        await PersonModel.deleteOne({name: /^Le/});

        expect(await PersonModel.countDocuments()).toBe(1);
        expect((await creditCount(a)) + (await creditCount(b))).toBe(1);
        expect(removeCloudinaryImage).toHaveBeenCalledTimes(1);
    });

    it("still deletes the person when Cloudinary fails", async () => {
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
        removeCloudinaryImage.mockRejectedValue(new Error("Cloudinary down"));
        const id = await insertPerson("Maya", "persons/maya");

        await expect((await PersonModel.findById(id))!.deleteOne()).resolves.toBeDefined();

        expect(await PersonModel.findById(id)).toBeNull();
        expect(errorSpy).toHaveBeenCalled();
        errorSpy.mockRestore();
    });
});
