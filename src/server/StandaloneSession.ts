import { PersistentIdSchema } from "@openfront/shared/WireSchemas";
import type { Express } from "express";
import rateLimit from "express-rate-limit";
import { SignJWT, jwtVerify } from "jose";
import crypto from "node:crypto";
import { ServerEnv } from "./ServerEnv";

function signingKey(): Uint8Array {
  const key = process.env.SESSION_SECRET;
  if (!key || key.length < 32)
    throw new Error("SESSION_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(key);
}

export async function verifyStandaloneSession(
  token: string,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"],
      issuer: "openfront-industrial",
      audience: ServerEnv.jwtAudience(),
    });
    return PersistentIdSchema.safeParse(payload.sub).success
      ? payload.sub!
      : null;
  } catch {
    return null;
  }
}

export function installStandaloneSession(app: Express): void {
  // Validate once at boot rather than discovering a missing secret on first join.
  signingKey();
  app.post(
    "/api/session",
    rateLimit({ windowMs: 60_000, limit: 20 }),
    async (req, res) => {
      // A UUID supplied by the browser is never trusted as an identity. Only a
      // previously signed session can retain identity across a refresh/rejoin.
      const previous =
        typeof req.body?.token === "string"
          ? await verifyStandaloneSession(req.body.token)
          : null;
      const id = previous ?? crypto.randomUUID();
      const token = await new SignJWT({})
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(id)
        .setIssuer("openfront-industrial")
        .setAudience(ServerEnv.jwtAudience())
        .setIssuedAt()
        .setExpirationTime("7d")
        .sign(signingKey());
      res.setHeader("Cache-Control", "no-store");
      res.json({ token, persistentId: id });
    },
  );
  app.get("/api/cluster.json", (_req, res) =>
    res.json({
      latest: ServerEnv.gitCommit(),
      servers: {
        [ServerEnv.instanceLetter()]: {
          host: ServerEnv.publicHost() ?? ServerEnv.domain(),
          numWorkers: ServerEnv.numWorkers(),
          version: ServerEnv.gitCommit(),
          state: "open",
        },
      },
    }),
  );
}
