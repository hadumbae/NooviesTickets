/**
 * React Native has no Web Crypto, but `common` uses nanoid, which calls `crypto.getRandomValues`.
 * expo-crypto provides it and ships inside Expo Go. Import this file before anything else.
 */
import { getRandomValues } from "expo-crypto";

if (typeof globalThis.crypto?.getRandomValues !== "function") {
  Object.defineProperty(globalThis, "crypto", {
    value: { ...globalThis.crypto, getRandomValues },
    configurable: true,
  });
}
