import { PrismaClient } from './src/generated/prisma/client.ts';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import * as bcrypt from 'bcryptjs';

const dbUrl = process.env.DATABASE_URL && process.env.DATABASE_URL !== 'undefined' ? process.env.DATABASE_URL : 'file:./dev.db';
const adapter = new PrismaLibSql({ url: dbUrl });
const prisma = new PrismaClient({ adapter });

async function seed() {
  console.log("Seeding more demo restaurants...");

  const hashedPassword = await bcrypt.hash("password123", 10);

  const restaurants = [
    {
      restaurantCode: "DEMO-002",
      name: "Burger Haven",
      slug: "burger-haven",
      email: "contact@burgerhaven.com",
      phone: "+1 555-0200",
      website: "https://burgerhaven.com",
      status: "INACTIVE",
      logoUrl: "https://ui-avatars.com/api/?name=Burger+Haven&background=F59E0B&color=fff",
      adminUsername: "burgeradmin",
    },
    {
      restaurantCode: "DEMO-003",
      name: "Sushi Zen",
      slug: "sushi-zen",
      email: "hello@sushizen.com",
      phone: "+1 555-0300",
      website: "https://sushizen.com",
      status: "PENDING",
      logoUrl: "https://ui-avatars.com/api/?name=Sushi+Zen&background=EF4444&color=fff",
      adminUsername: "sushiadmin",
    },
    {
      restaurantCode: "DEMO-004",
      name: "Pasta Paradise",
      slug: "pasta-paradise",
      email: "ciao@pastaparadise.com",
      phone: "+1 555-0400",
      website: "https://pastaparadise.com",
      status: "SUSPENDED",
      logoUrl: "https://ui-avatars.com/api/?name=Pasta+Paradise&background=10B981&color=fff",
      adminUsername: "pastaadmin",
    },
    {
      restaurantCode: "DEMO-005",
      name: "Taco Fiesta",
      slug: "taco-fiesta",
      email: "hola@tacofiesta.com",
      phone: "+1 555-0500",
      website: "https://tacofiesta.com",
      status: "ACTIVE",
      logoUrl: "https://ui-avatars.com/api/?name=Taco+Fiesta&background=EC4899&color=fff",
      adminUsername: "tacoadmin",
    }
  ];

  for (const data of restaurants) {
    const existing = await prisma.restaurant.findUnique({ where: { slug: data.slug } });
    if (existing) {
      console.log(`Skipping ${data.name}, already exists.`);
      continue;
    }

    await prisma.restaurant.create({
      data: {
        restaurantCode: data.restaurantCode,
        name: data.name,
        slug: data.slug,
        email: data.email,
        phone: data.phone,
        website: data.website,
        businessRegistrationNumber: `BRN-${Math.floor(Math.random() * 10000000)}`,
        description: `A lovely place to eat ${data.name}.`,
        status: data.status,
        logoUrl: data.logoUrl,
        users: {
          create: {
            email: data.email,
            username: data.adminUsername,
            firstName: "Admin",
            lastName: data.name,
            password: hashedPassword,
            role: "RESTAURANT_ADMIN",
            mustChangePassword: false,
          }
        },
        branches: {
          create: {
            name: "Main Branch",
            address: "123 Food Street",
            city: "Metropolis",
            district: "Downtown",
            postalCode: "10001",
            phone: data.phone,
            email: data.email,
            status: "ACTIVE"
          }
        },
        theme: {
          create: {
            customerPrimaryColor: "#3B82F6",
            customerSecondaryColor: "#1E293B",
            customerAccentColor: "#10B981",
            customerBackgroundColor: "#0F172A",
            customerTextColor: "#F8FAFC",
            adminPrimaryColor: "#3B82F6",
            adminSecondaryColor: "#1E293B",
            adminAccentColor: "#10B981",
          }
        }
      }
    });

    console.log(`Created restaurant: ${data.name} [${data.status}]`);
  }
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
