import {describe, expect, it} from "vitest";
import {GenreQueryMatchStageSchema} from "@/domains/genres/_feat/validate-query/GenreQueryMatchStageSchema";

describe("GenreQueryMatchStageSchema", () => {
    it("matches genre names containing the filter, ignoring case", () => {
        const {$match} = GenreQueryMatchStageSchema.parse({name: "  fiction "});
        expect($match).toEqual({name: {$regex: "fiction", $options: "i"}});

        const regex = new RegExp($match.name!.$regex, $match.name!.$options);
        expect(regex.test("Science Fiction")).toBe(true);
        expect(regex.test("Fantasy")).toBe(false);
    });

    it("matches each word in order with anything between them", () => {
        const {$match} = GenreQueryMatchStageSchema.parse({name: "science fiction"});
        expect($match.name).toEqual({$regex: "science.*fiction", $options: "i"});
    });

    it("escapes regex characters so they match literally", () => {
        const {$match} = GenreQueryMatchStageSchema.parse({name: "Sci-Fi (.*)"});
        expect($match.name!.$regex).toBe("Sci-Fi.*\\(\\.\\*\\)");
    });

    it("keeps the featured filter as an exact match", () => {
        expect(GenreQueryMatchStageSchema.parse({isFeatured: "true"})).toEqual({$match: {isFeatured: true}});
    });

    it("leaves out filters that are not given or empty", () => {
        expect(GenreQueryMatchStageSchema.parse({})).toEqual({$match: {}});
        expect(GenreQueryMatchStageSchema.parse({name: ""})).toEqual({$match: {}});
    });
});
