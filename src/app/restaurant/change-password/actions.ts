"use server";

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

  // Mock checking current password
  if (currentPassword !== "password") {
     return { success: false, error: "Current password is incorrect. (Hint: 'password')" };
  }

  // Mock success
  return { success: true };
}
