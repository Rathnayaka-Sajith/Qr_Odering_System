"use server";

// Removed backend dependencies for purely frontend execution

export async function createRestaurant(data: any) {
  try {
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Return mock success
    return { 
      success: true, 
      restaurantId: `mock-res-${Date.now()}`, 
      restaurantCode: `RES-${Math.floor(Math.random() * 100000).toString().padStart(6, '0')}` 
    };

  } catch (error: any) {
    console.error("Error creating restaurant:", error);
    return { success: false, error: "Failed to create restaurant (Mock Error)." };
  }
}
