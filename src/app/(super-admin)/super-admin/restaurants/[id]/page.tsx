import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import RestaurantDetailsClient, { RestaurantDetails } from "./RestaurantDetailsClient";

export const dynamic = "force-dynamic";

export default async function RestaurantDetailsPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  let initialData: RestaurantDetails | undefined;

  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { RestaurantID: resolvedParams.id },
      include: {
        Branch: { orderBy: { createdAt: "asc" } },
        User: { where: { role: "RESTAURANT_ADMIN" }, take: 1 },
        POSConnection: { take: 1 },
      },
    });

    if (!restaurant) {
      notFound();
    }

    const admin = restaurant.User[0];
    const primaryBranch = restaurant.Branch[0];
    const pos = restaurant.POSConnection[0];
    const isActive = restaurant.status === "ACTIVE";

    initialData = {
      id: restaurant.RestaurantID,
      name: restaurant.Name,
      restaurantCode: restaurant.restaurantCode || restaurant.RestaurantID,
      slug: restaurant.slug || restaurant.RestaurantID,
      email: restaurant.email || "",
      phone: restaurant.phone || "",
      status: (restaurant.status as "ACTIVE" | "INACTIVE" | "PENDING") || "ACTIVE",
      posConnection: {
        type: pos?.type || "MOCK_POS",
        status: pos?.status || "ACTIVE",
        apiUrl: pos?.apiUrl || "",
      },
      admin: {
        firstName: admin?.firstName || "",
        lastName: admin?.lastName || "",
        username: admin?.username || "",
        email: admin?.email || "",
        mustChangePassword: admin?.mustChangePassword ?? false,
      },
      branch: {
        name: primaryBranch?.name || "Main Branch",
        city: primaryBranch?.city || restaurant.AddressCity || "",
        address: primaryBranch?.address || `${restaurant.AddressNumber} ${restaurant.AddressRoad}`.trim(),
      },
      branchesList: restaurant.Branch.map((b) => ({
        id: b.id,
        name: b.name,
        city: b.city || "",
        address: b.address || "",
        tables: 0,
        qrActive: b.status === "ACTIVE",
        terminalStatus: b.status === "ACTIVE" ? "ONLINE" : "OFFLINE",
        status: (b.status as "ACTIVE" | "INACTIVE") || "ACTIVE",
      })),
      settings: {
        onlineOrdering: isActive,
        tableQrOrdering: isActive,
        cardPayment: true,
        aiMenuParsing: true,
        autoAcceptOrders: true,
        menuAutoSync: true,
        maintenanceMode: !isActive,
      },
    };
  } catch (error) {
    console.error("Failed to fetch restaurant details:", error);
  }

  return (
    <RestaurantDetailsClient
      initialId={resolvedParams.id}
      initialData={initialData}
    />
  );
}
