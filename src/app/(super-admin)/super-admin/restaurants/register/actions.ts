"use server";

// Removed backend dependencies for purely frontend execution

export async function createRestaurant(data: any) {
  try {
    // 1. Generate dummy restaurantCode
    const restaurantCode = `RES-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    
    // Simulate network delay and processing time for the complex transaction
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Normally this would use revalidatePath('/super-admin/restaurants')
    // but since we are completely disconnected from the backend, we don't need it.
    
    return { success: true, restaurantId: `dummy-id-${Date.now()}`, restaurantCode };

  } catch (error: any) {
    console.error("Error creating restaurant:", error);
    return { success: false, error: error.message || "Failed to create restaurant." };
  }
}
