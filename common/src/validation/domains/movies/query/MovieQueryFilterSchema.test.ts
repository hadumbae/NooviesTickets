import {describe, expect, it} from "vitest";
import {MovieQueryFilterSchema} from "./MovieQueryFilterSchema";

describe("MovieQueryFilterSchema", () => {
    describe.each(["isReleased", "isAvailable"] as const)("%s", (key) => {
        it.each([
            {value: "", expected: undefined},
            {value: undefined, expected: undefined},
            {value: null, expected: undefined},
            {value: "true", expected: true},
            {value: "false", expected: false},
            {value: true, expected: true},
            {value: false, expected: false},
        ])("parses $value as $expected", ({value, expected}) => {
            const result = MovieQueryFilterSchema.safeParse({[key]: value});

            expect(result.success).toBe(true);
            expect(result.data?.[key]).toBe(expected);
        });

        it("rejects values that are not booleans", () => {
            expect(MovieQueryFilterSchema.safeParse({[key]: "maybe"}).success).toBe(false);
        });
    });
});
