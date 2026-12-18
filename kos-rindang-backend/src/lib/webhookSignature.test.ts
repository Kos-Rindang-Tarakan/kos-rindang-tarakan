import { describe, expect, test } from "bun:test";

import { verifyWahaSignature } from "@/lib/webhookSignature";

const SECRET = "test-secret";
const BODY = Buffer.from("hello waha");
const VALID =
  "1f0200540995f8efd1e360efa557b91e9cd723d71b930f66d3081c67b0aaf2748b22a95c99ea30b2ea703d0b9574dbdf002edfbbbbcfdcfc3c6e35e45d76eae4";

describe("verifyWahaSignature", () => {
  test("accepts a correctly signed body", () => {
    expect(verifyWahaSignature(BODY, VALID, SECRET)).toBe(true);
  });

  test("rejects tampered bodies and wrong secrets", () => {
    expect(verifyWahaSignature(Buffer.from("tampered"), VALID, SECRET)).toBe(false);
    expect(verifyWahaSignature(BODY, VALID, "other-secret")).toBe(false);
  });

  test("rejects missing inputs", () => {
    expect(verifyWahaSignature(undefined, VALID, SECRET)).toBe(false);
    expect(verifyWahaSignature(BODY, undefined, SECRET)).toBe(false);
  });
});
