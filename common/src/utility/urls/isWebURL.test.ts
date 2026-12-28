import {describe, expect, it} from "vitest";
import {isWebURL} from "./isWebURL";

describe("isWebURL", () => {
    it.each([
        "https://www.google.com",
        "http://example.com/page?x=1#top",
        "https://example.co.uk:8080/trailer",
        "https://xn--bcher-kva.example",
    ])("accepts %j", (value) => {
        expect(isWebURL(value)).toBe(true);
    });

    it.each([
        "google.com",
        "javascript:alert(1)",
        "ftp://example.com/file",
        "https://user:pass@example.com",
        "https://localhost",
        "https://192.168.0.1",
        "https://google.",
        "https://example.c0m",
        "",
    ])("refuses %j", (value) => {
        expect(isWebURL(value)).toBe(false);
    });
});
