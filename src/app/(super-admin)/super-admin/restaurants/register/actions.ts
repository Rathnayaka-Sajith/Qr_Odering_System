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
  }
}
