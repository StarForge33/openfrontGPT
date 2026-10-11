// @vitest-environment node
import express from "express";
import { SignJWT } from "jose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  installStandaloneSession,
  verifyStandaloneSession,
} from "../../src/server/StandaloneSession";
import { verifyClientToken } from "../../src/server/jwt";

const TEST_KEY = "test-only-industrial-session-secret-0000000000";
const ID = "b19d46a2-9149-4c16-86b7-a0caee7a0f47";
const key = new TextEncoder().encode(TEST_KEY);
async function signed(audience = "localhost", expires = "1h") {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(ID)
    .setIssuer("openfront-industrial")
    .setAudience(audience)
    .setExpirationTime(expires)
    .sign(key);
}
beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", TEST_KEY);
  vi.stubEnv("DOMAIN", "localhost");
  vi.stubEnv("STANDALONE", "true");
});
afterEach(() => vi.unstubAllEnvs());

describe("independent guest identity", () => {
  it("accepts a signed session, without querying the upstream account API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const token = await signed();
    expect(await verifyStandaloneSession(token)).toBe(ID);
    expect(await verifyClientToken(token)).toEqual({
      type: "success",
      persistentId: ID,
      claims: null,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
  it("rejects a UUID supplied as a token, tampering, expiration and another host", async () => {
    expect((await verifyClientToken(ID)).type).toBe("error");
    expect(
      await verifyStandaloneSession((await signed()).slice(0, -8) + "AAAAAAAA"),
    ).toBeNull();
    expect(
      await verifyStandaloneSession(await signed("another-host")),
    ).toBeNull();
    expect(
      await verifyStandaloneSession(await signed("localhost", "-1h")),
    ).toBeNull();
  });
  it("refuses to start without a sufficiently long server secret", () => {
    vi.stubEnv("SESSION_SECRET", "short");
    expect(() => installStandaloneSession(express())).toThrow("SESSION_SECRET");
  });
});
