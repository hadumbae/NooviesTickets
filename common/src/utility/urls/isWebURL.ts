/**
 * @fileoverview Checks whether a string is an http or https address on a named host.
 */

/** A top-level domain: letters only (`com`, `co`), or a punycode label (`xn--…`). */
const TOP_LEVEL_DOMAIN_PATTERN = /^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/i;

/**
 * Whether a string is an http or https address on a named host.
 *
 * The string must already include its scheme. Refuses other schemes (`javascript:`, `ftp:`, `mailto:`),
 * addresses carrying a username or password, bare hosts without a domain (`localhost`) and IP addresses.
 */
export function isWebURL(value: string): boolean {
    let url: URL;

    try {
        url = new URL(value);
    } catch {
        return false;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    if (url.username || url.password) return false;

    const labels = url.hostname.split(".");
    const topLevelDomain = labels[labels.length - 1];

    return labels.length >= 2
        && labels.every(label => label.length > 0)
        && TOP_LEVEL_DOMAIN_PATTERN.test(topLevelDomain);
}
