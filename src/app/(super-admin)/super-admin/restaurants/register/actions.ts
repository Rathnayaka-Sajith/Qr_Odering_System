"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { validAdminPassword } from "@/lib/admin-session";

type Registration = {
  name: string; slug: string; city: string; address: string; phone: string;
  adminName: string; username: string; email: string; password: string;
};

export async function createRestaurant(input: Registration, operatorEmail: string, operatorPassword: string) {
  const operator = await prisma.superAdmin.findFirst({
    where: { Email: { equals: operatorEmail.trim(), mode: 'insensitive' } },
  });
  if (!operator || !operatorPassword || Buffer.byteLength(operatorPassword) > 72 ||
      !await bcrypt.compare(operatorPassword, operator.PasswordHash)) {
    return { error: 'Enter valid Supabase super-admin credentials to create this account.' };
  }

  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const id = input.slug.trim().toLowerCase();
  if (!/^[a-z0-9._-]{1,64}$/.test(username) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
      !/^[a-z0-9-]{1,64}$/.test(id) || !input.name.trim() || !input.adminName.trim() ||
      !validAdminPassword(input.password)) {
    return { error: 'Check the restaurant name and slug, admin name, email, username and initial password (8 characters minimum, 72 bytes maximum).' };
  }
  try {
    await prisma.restaurant.create({ data: {
      RestaurantID: id, SuperAdminID: operator.SuperAdminID, Name: input.name.trim(),
      AddressNumber: '', AddressRoad: input.address.trim(), AddressCity: input.city.trim(),
      Contacts: input.phone.trim() ? { create: { ContactNum: input.phone.trim() } } : undefined,
      Admins: { create: { Name: input.adminName.trim(), Username: username, Email: email,
        Password: await bcrypt.hash(input.password, 12), Role: 'MANAGER', MustChangePassword: true } },
    } });
    return { restaurantId: id };
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002') {
      return { error: 'That restaurant slug, username or email is already in use.' };
    }
    return { error: 'Could not create the restaurant and admin account.' };
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

interface CreateRestaurantInput {
  restaurant: {
    name: string;
    slug?: string;
    businessRegistrationNumber?: string;
    email?: string;
    phone?: string;
    website?: string;
    description?: string;
    status?: string;
  };
  admin: {
    firstName?: string;
    lastName?: string;
    email: string;
    phone?: string;
    username?: string;
    password: string;
  };
  branding?: {
    logoUrl?: string;
    customerPrimaryColor?: string;
    customerSecondaryColor?: string;
    customerAccentColor?: string;
    customerBackgroundColor?: string;
    customerTextColor?: string;
    adminPrimaryColor?: string;
    adminSecondaryColor?: string;
    adminAccentColor?: string;
  };
  branch?: {
    name?: string;
    address?: string;
    city?: string;
    district?: string;
    postalCode?: string;
    phone?: string;
    email?: string;
    status?: string;
  };
  pos?: {
    configureNow?: boolean;
    type?: string;
    apiUrl?: string;
    externalPosId?: string;
    apiCredentials?: string;
    connectionTimeout?: string | number;
  };
}

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function generateRestaurantCode() {
  return `RES-${Math.floor(100000 + Math.random() * 900000)}`;
}

export async function createRestaurant(data: CreateRestaurantInput) {
  try {
    const name = data.restaurant?.name?.trim();
    const adminEmail = data.admin?.email?.trim().toLowerCase();
    const adminPassword = data.admin?.password;

    if (!name || !adminEmail || !adminPassword) {
      return {
        success: false,
        error: "Restaurant name, admin email, and admin password are required.",
      };
    }

    const baseSlug = toSlug(data.restaurant.slug || name) || `restaurant-${Date.now()}`;
    const existingSlug = await prisma.restaurant.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (existingUser) {
      return {
        success: false,
        error: "A user with this admin email already exists.",
      };
    }

    const username = data.admin.username?.trim() || null;
    if (username) {
      const existingUsername = await prisma.user.findUnique({ where: { username } });
      if (existingUsername) {
        return {
          success: false,
          error: "This admin username is already taken.",
        };
      }
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const restaurantCode = generateRestaurantCode();
    const restaurantId = crypto.randomUUID();
    const restaurantStatus = data.restaurant.status || "ACTIVE";

    // Ensure a SuperAdmin record exists for the foreign key fk_restaurant_superadmin
    let superAdmin = await prisma.superAdmin.findFirst();
    if (!superAdmin) {
      const userSuperAdmin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
      superAdmin = await prisma.superAdmin.create({
        data: {
          SuperAdminID: crypto.randomUUID(),
          Name: userSuperAdmin
            ? [userSuperAdmin.firstName, userSuperAdmin.lastName].filter(Boolean).join(" ") || "Super Admin"
            : "Super Admin",
          Email: userSuperAdmin?.email || "admin@qmenu.com",
          PasswordHash: userSuperAdmin?.password || hashedPassword,
        },
      });
    }

    const created = await prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.create({
        data: {
          RestaurantID: restaurantId,
          SuperAdminID: superAdmin.SuperAdminID,
          Name: name,
          AddressNumber: data.branch?.postalCode?.trim() || "1",
          AddressRoad: data.branch?.address?.trim() || "Main St",
          AddressCity: data.branch?.city?.trim() || "Colombo",
          SubscriptionStatus:
            restaurantStatus === "INACTIVE"
              ? "INACTIVE"
              : restaurantStatus === "PENDING"
              ? "TRIAL"
              : "ACTIVE",
          restaurantCode,
          slug,
          email: data.restaurant.email?.trim() || null,
          phone: data.restaurant.phone?.trim() || null,
          website: data.restaurant.website?.trim() || null,
          businessRegistrationNumber: data.restaurant.businessRegistrationNumber?.trim() || null,
          description: data.restaurant.description?.trim() || null,
          status: restaurantStatus,
          logoUrl: data.branding?.logoUrl || null,
        },
      });

      const adminUser = await tx.user.create({
        data: {
          email: adminEmail,
          username,
          password: hashedPassword,
          firstName: data.admin.firstName?.trim() || null,
          lastName: data.admin.lastName?.trim() || null,
          phone: data.admin.phone?.trim() || null,
          role: "RESTAURANT_ADMIN",
          mustChangePassword: true,
          restaurantId: restaurant.RestaurantID,
        },
      });

      const existingRestAdmin = await tx.restaurantAdmin.findUnique({
        where: { Email: adminEmail },
      });
      if (!existingRestAdmin) {
        const fullName =
          [data.admin.firstName?.trim(), data.admin.lastName?.trim()].filter(Boolean).join(" ") ||
          username ||
          adminEmail;
        await tx.restaurantAdmin.create({
          data: {
            AdminID: crypto.randomUUID(),
            RestaurantID: restaurant.RestaurantID,
            Name: fullName,
            Email: adminEmail,
            Password: hashedPassword,
            Role: "OWNER",
          },
        });
      }

      await tx.branch.create({
        data: {
          restaurantId: restaurant.RestaurantID,
          name: data.branch?.name?.trim() || "Main Branch",
          address: data.branch?.address?.trim() || null,
          city: data.branch?.city?.trim() || null,
          district: data.branch?.district?.trim() || null,
          postalCode: data.branch?.postalCode?.trim() || null,
          phone: data.branch?.phone?.trim() || null,
          email: data.branch?.email?.trim() || null,
          status: data.branch?.status || restaurantStatus,
        },
      });

      if (data.branding) {
        await tx.restaurantTheme.create({
          data: {
            restaurantId: restaurant.RestaurantID,
            customerAccentColor: data.branding.customerAccentColor || "#22C55E",
            customerBackgroundColor: data.branding.customerBackgroundColor || "#F8FAFC",
            customerTextColor: data.branding.customerTextColor || "#111827",
            adminPrimaryColor: data.branding.adminPrimaryColor || "#1E3A8A",
            adminSecondaryColor: data.branding.adminSecondaryColor || "#1E40AF",
            adminAccentColor: data.branding.adminAccentColor || "#3B82F6",
          },
        });
      }

      const timeoutNum = Number(data.pos?.connectionTimeout ?? 5000);
      await tx.pOSConnection.create({
        data: {
          restaurantId: restaurant.RestaurantID,
          type: data.pos?.type || "MOCK_POS",
          apiUrl: data.pos?.apiUrl?.trim() || null,
          externalPosId: data.pos?.externalPosId?.trim() || null,
          apiCredentials: data.pos?.apiCredentials?.trim() || null,
          connectionTimeout: Number.isFinite(timeoutNum) ? timeoutNum : 5000,
          status: "ACTIVE",
        },
      });

      await tx.auditLog.create({
        data: {
          action: "CREATE_RESTAURANT",
          actorId: adminUser.id,
          restaurantId: restaurant.RestaurantID,
          details: `Registered restaurant "${restaurant.Name}" (${restaurant.restaurantCode})`,
        },
      });

      return restaurant;
    });

    revalidatePath("/super-admin/restaurants");
    return {
      success: true,
      restaurantId: created.RestaurantID,
      restaurantCode: created.restaurantCode || created.RestaurantID,
    };
  } catch (error: unknown) {
    console.error("Error creating restaurant:", error);
    const message = error instanceof Error ? error.message : "Failed to create restaurant.";
    return { success: false, error: message };
  }
}
