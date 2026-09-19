"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

export async function createRestaurant(data: any) {
  try {
    // 1. Generate unique restaurantCode (e.g. RES-XXXXXX)
    const count = await prisma.restaurant.count();
    const restaurantCode = `RES-${String(count + 1).padStart(6, '0')}`;

    // 2. Hash initial password
    const hashedPassword = await bcrypt.hash(data.admin.password, 10);

    // 3. Prisma Transaction to insert all data atomically
    const result = await prisma.$transaction(async (tx) => {
      // Create Restaurant
      const restaurant = await tx.restaurant.create({
        data: {
          restaurantCode,
          name: data.restaurant.name,
          slug: data.restaurant.slug,
          email: data.restaurant.email,
          phone: data.restaurant.phone,
          website: data.restaurant.website,
          businessRegistrationNumber: data.restaurant.businessRegistrationNumber,
          description: data.restaurant.description,
          status: data.restaurant.status || "ACTIVE",
          logoUrl: data.branding.logoUrl, // Note: In a real app, you'd upload the image first and pass the URL
        }
      });

      // Create Admin User
      const admin = await tx.user.create({
        data: {
          email: data.admin.email,
          username: data.admin.username,
          password: hashedPassword,
          firstName: data.admin.firstName,
          lastName: data.admin.lastName,
          phone: data.admin.phone,
          role: "RESTAURANT_MANAGER",
          mustChangePassword: true,
          restaurantId: restaurant.id,
        }
      });

      // Create Branding Theme
      const theme = await tx.restaurantTheme.create({
        data: {
          restaurantId: restaurant.id,
          customerPrimaryColor: data.branding.customerPrimaryColor,
          customerSecondaryColor: data.branding.customerSecondaryColor,
          customerAccentColor: data.branding.customerAccentColor,
          customerBackgroundColor: data.branding.customerBackgroundColor,
          customerTextColor: data.branding.customerTextColor,
          adminPrimaryColor: data.branding.adminPrimaryColor,
          adminSecondaryColor: data.branding.adminSecondaryColor,
          adminAccentColor: data.branding.adminAccentColor,
        }
      });

      // Create Initial Branch
      const branch = await tx.branch.create({
        data: {
          restaurantId: restaurant.id,
          name: data.branch.name,
          address: data.branch.address,
          city: data.branch.city,
          district: data.branch.district,
          postalCode: data.branch.postalCode,
          phone: data.branch.phone,
          email: data.branch.email,
          status: data.branch.status || "ACTIVE",
        }
      });

      // Create POS Connection (if configured)
      if (data.pos && data.pos.type !== "SKIP") {
        await tx.pOSConnection.create({
          data: {
            restaurantId: restaurant.id,
            type: data.pos.type, // MOCK_POS, CLOUD_POS, LEGACY_POS
            apiUrl: data.pos.apiUrl,
            externalPosId: data.pos.externalPosId,
            apiCredentials: data.pos.apiCredentials,
            connectionTimeout: data.pos.connectionTimeout ? parseInt(data.pos.connectionTimeout) : null,
            status: data.pos.type === "MOCK_POS" ? "CONNECTED" : "NOT_CONFIGURED",
          }
        });
      }

      // Audit log
      await tx.auditLog.create({
        data: {
          action: "RESTAURANT_CREATED",
          actorId: "super-admin-process", // Should ideally be from session, but for now hardcode or pass from client
          restaurantId: restaurant.id,
          details: JSON.stringify({ name: restaurant.name, code: restaurantCode })
        }
      });

      return restaurant;
    });

    revalidatePath('/super-admin/restaurants');
    return { success: true, restaurantId: result.id, restaurantCode: result.restaurantCode };

  } catch (error: any) {
    console.error("Error creating restaurant:", error);
    // Check for unique constraint failures
    if (error.code === 'P2002') {
      const target = error.meta?.target;
      return { success: false, error: `A record with this ${target} already exists.` };
    }
    return { success: false, error: error.message || "Failed to create restaurant." };
  }
}
