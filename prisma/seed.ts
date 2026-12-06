import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set in .env or .env.local");
  }

  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const email = process.env.SUPER_ADMIN_EMAIL || "admin@qmenu.com";
    const password = process.env.SUPER_ADMIN_PASSWORD || "Admin@123";
    const hashedPassword = await bcrypt.hash(password, 10);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (!existing) {
      await prisma.user.create({
        data: {
          email,
          username: "superadmin",
          password: hashedPassword,
          firstName: "Super",
          lastName: "Admin",
          role: "SUPER_ADMIN",
          mustChangePassword: false,
        },
      });
      console.log(`Seeded Super Admin: ${email} / ${password}`);
    } else {
      console.log(`Super Admin already exists: ${email}`);
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
