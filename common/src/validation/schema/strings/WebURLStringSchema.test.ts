import {describe, expect, it} from "vitest";
import {WebURLStringSchema} from "./WebURLStringSchema";

describe("WebURLStringSchema", () => {
    it.each([
        ["https://www.google.com", "https://www.google.com"],
        ["http://example.com/page?x=1#top", "http://example.com/page?x=1#top"],
        ["www.google.com", "https://www.google.com"],
        ["google.com", "https://google.com"],
        ["  google.com/watch?v=abc  ", "https://google.com/watch?v=abc"],
        ["youtu.be/dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ"],
        ["HTTPS://Example.COM", "HTTPS://Example.COM"],
        ["example.co.uk:8080/trailer", "https://example.co.uk:8080/trailer"],
    ])("accepts %j as %j", (input, output) => {
        const result = WebURLStringSchema.safeParse(input);

        expect(result.success).toBe(true);
        expect(result.data).toBe(output);
    });

    it.each([
        "javascript:alert(1)",
        "JavaScript://%0Aalert(1)",
        "data:text/html,<script>alert(1)</script>",
        "mailto:someone@example.com",
        "ftp://example.com/file",
        "https://user:pass@example.com",
        "not-a-url",
        "localhost",
        "12345",
        "https://192.168.0.1",
        "google",
        "google.",
        "goo gle.com",
        "",
    ])("refuses %j", (input) => {
        const result = WebURLStringSchema.safeParse(input);

        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe("Must be a valid URL.");
    });

    it("refuses non-strings", () => {
        expect(WebURLStringSchema.safeParse(42).success).toBe(false);
        expect(WebURLStringSchema.safeParse(undefined).success).toBe(false);
    });
});
