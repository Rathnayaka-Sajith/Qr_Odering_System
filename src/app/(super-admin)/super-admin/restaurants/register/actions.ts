"use server";

import { revalidatePath } from "next/cache";

export async function createRestaurant(data: any) {
  try {
    // Mock successful creation for UI template
    console.log("Mock create restaurant:", data);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    revalidatePath('/super-admin/restaurants');
    return { success: true, restaurantId: "mock-id-" + Date.now(), restaurantCode: "RES-999999" };

  } catch (error: any) {
    console.error("Error creating restaurant:", error);
    return { success: false, error: error.message || "Failed to create restaurant." };
  }
}
