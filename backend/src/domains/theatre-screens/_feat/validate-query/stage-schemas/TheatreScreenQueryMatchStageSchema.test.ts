import {describe, expect, it} from "vitest";
import {
    TheatreScreenQueryMatchStageSchema
} from "@/domains/theatre-screens/_feat/validate-query/stage-schemas/TheatreScreenQueryMatchStageSchema";

describe("TheatreScreenQueryMatchStageSchema", () => {
    it("matches screen names containing the filter, ignoring case", () => {
        const {$match} = TheatreScreenQueryMatchStageSchema.parse({name: "imax"});
        expect($match).toEqual({name: {$regex: "imax", $options: "i"}});

        const regex = new RegExp($match.name!.$regex, $match.name!.$options);
        expect(regex.test("Screen 3 IMAX")).toBe(true);
    });

    it("keeps numeric filters as exact matches", () => {
        expect(TheatreScreenQueryMatchStageSchema.parse({capacity: "120"})).toEqual({$match: {capacity: 120}});
    });

    it("leaves out filters that are not given", () => {
        expect(TheatreScreenQueryMatchStageSchema.parse({})).toEqual({$match: {}});
    });
});
