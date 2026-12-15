import {describe, expect, it} from "vitest";
import {generateSlug} from "./generateSlug";

describe("generateSlug", () => {
    it("slugifies the text and adds a 6-character id", () => {
        expect(generateSlug("Science Fiction")).toMatch(/^science-fiction-[a-z0-9]{6}$/);
    });

    it("never exceeds 50 characters, suffix included", () => {
        const slug = generateSlug("Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb");
        expect(slug.length).toBeLessThanOrEqual(50);
        expect(slug).toMatch(/^dr-strangelove-or-how-i-learned-to-stop-wor-[a-z0-9]{6}$/);
    });

    it("does not leave a double dash when the cut lands on a word break", () => {
        const slug = generateSlug(`${"a".repeat(43)} b`);
        expect(slug).toMatch(/^a{43}-[a-z0-9]{6}$/);
    });

    it("respects custom id and max lengths", () => {
        const slug = generateSlug("A very long theatre name indeed", 4, 20);
        expect(slug.length).toBeLessThanOrEqual(20);
        expect(slug).toMatch(/^a-very-long-the-[a-z0-9]{4}$/);
    });

    it("falls back to the id alone when the text has no slug characters", () => {
        expect(generateSlug("!!!")).toMatch(/^[a-z0-9]{6}$/);
    });
});
