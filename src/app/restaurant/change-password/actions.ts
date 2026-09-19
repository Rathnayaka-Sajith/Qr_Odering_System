"use server";

import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function changeInitialPassword(formData: FormData) {
  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (newPassword !== confirmPassword) {
    return { success: false, error: "New passwords do not match." };
  }

  if (newPassword.length < 8) {
    return { success: false, error: "Password must be at least 8 characters long." };
  }

  const session = await getServerSession(authOptions);
  
  if (!session || !session.user || !session.user.id) {
    return { success: false, error: "Unauthorized" };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id }
  });

  if (!user) {
    return { success: false, error: "User not found" };
  }

  const isCorrect = await bcrypt.compare(currentPassword, user.password);
  
  if (!isCorrect) {
    return { success: false, error: "Current password is incorrect." };
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: user.id },
    data: { 
      password: hashedPassword,
      mustChangePassword: false,
    }
  });

  return { success: true };
}
