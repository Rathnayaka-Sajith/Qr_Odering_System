import { PrismaClient } from '../generated/prisma/client';
<<<<<<< HEAD
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { createClient } from '@libsql/client';

const dbUrl = process.env.DATABASE_URL && process.env.DATABASE_URL !== 'undefined' ? process.env.DATABASE_URL : 'file:./dev.db';

const libsql = createClient({
  url: dbUrl,
});

const adapter = new PrismaLibSql(libsql);
=======
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

<<<<<<< HEAD
export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter })
=======
const createPrismaClient = () => {
  const adapter = new PrismaBetterSqlite3({ url: 'file:./dev.db' });
  return new PrismaClient({ adapter });
};
>>>>>>> 5e213f44cc4543adbc641ee8c2c67edc730c667c

const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export { prisma };
