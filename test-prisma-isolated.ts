const { PrismaClient } = require('./src/generated/prisma');
const { PrismaLibSql } = require('@prisma/adapter-libsql');
const { createClient } = require('@libsql/client');

async function run() {
  const url = 'file:./dev.db';
  console.log("Creating libsql client with URL:", url);
  const libsql = createClient({ url });
  
  const adapter = new PrismaLibSql(libsql);
  const prisma = new PrismaClient({ adapter });

  try {
    const count = await prisma.restaurant.count();
    console.log("Restaurant count:", count);
  } catch (e) {
    console.error("ERROR:", e);
  }
}

run();
