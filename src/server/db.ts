import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

/** The single demo identity for this local build (auth is stubbed). */
export const DEMO_HANDLE = "nova";

export async function getDemoUser() {
  const user = await db.user.findUnique({ where: { handle: DEMO_HANDLE } });
  if (!user) throw new Error("Demo user missing — run `npm run setup` to seed the database.");
  return user;
}
