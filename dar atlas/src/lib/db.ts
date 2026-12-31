import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Netlify Database expose sa chaîne de connexion dans NETLIFY_DB_URL
 * (builds, fonctions et Edge). En local ou sur un autre hébergeur, on
 * utilise DATABASE_URL (PostgreSQL).
 */
function databaseUrl(): string | undefined {
  return process.env.NETLIFY_DB_URL?.trim() || process.env.DATABASE_URL?.trim() || undefined;
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(),
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
