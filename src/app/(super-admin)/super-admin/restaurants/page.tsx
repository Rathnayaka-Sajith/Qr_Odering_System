import React from 'react';
import { prisma } from '@/lib/prisma';
import RestaurantsClient from './RestaurantsClient';

export const dynamic = 'force-dynamic';

export default async function RestaurantsPage() {
  let formattedRestaurants: {
    id: string;
    name: string;
    location: string;
    branches: number;
    owner: string;
    status: string;
    posType: string;
    added: string;
  }[] = [];
  let dbError: string | null = null;

  try {
    const restaurants = await prisma.restaurant.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        Branch: {
          select: { id: true, city: true, address: true },
        },
        User: {
          where: { role: 'RESTAURANT_ADMIN' },
          take: 1,
          select: { firstName: true, lastName: true, email: true },
        },
        RestaurantAdmin: {
          take: 1,
          select: { Name: true, Email: true },
        },
        POSConnection: {
          take: 1,
          select: { type: true },
        },
      },
    });

    formattedRestaurants = restaurants.map((r) => {
      const primaryBranch = r.Branch[0];
      const userAdmin = r.User[0];
      const restAdmin = r.RestaurantAdmin[0];

      const locationParts = primaryBranch
        ? [primaryBranch.city, primaryBranch.address].filter(Boolean)
        : [r.AddressCity, r.AddressNumber, r.AddressRoad].filter(Boolean);

      const ownerName = userAdmin
        ? [userAdmin.firstName, userAdmin.lastName].filter(Boolean).join(' ') || userAdmin.email
        : restAdmin?.Name || restAdmin?.Email || 'Unassigned';

      return {
        id: r.RestaurantID,
        name: r.Name,
        location: locationParts.join(', ') || 'No location',
        branches: r.Branch.length || 1,
        owner: ownerName,
        status: r.status,
        posType: r.POSConnection[0]?.type || 'MOCK_POS',
        added: r.createdAt.toISOString().split('T')[0],
      };
    });
  } catch (error) {
    console.error('Failed to fetch restaurants from PostgreSQL:', error);
    dbError = error instanceof Error ? error.message : 'Failed to connect to PostgreSQL database.';
  }

  return <RestaurantsClient restaurants={formattedRestaurants} dbError={dbError} />;
}
