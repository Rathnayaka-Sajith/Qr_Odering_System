import React from 'react';
import { prisma } from '@/lib/prisma';
import RestaurantsClient from './RestaurantsClient';

export default async function RestaurantsPage() {
  const restaurantsData = await prisma.restaurant.findMany({
    include: {
      users: true,
      branches: true,
    },
    orderBy: { createdAt: 'desc' }
  });

  const formattedRestaurants = restaurantsData.map((restaurant) => {
    const owner = restaurant.users.find(u => u.role === 'RESTAURANT_MANAGER');
    const branch = restaurant.branches[0];
    
    return {
      id: restaurant.id,
      name: restaurant.name,
      location: branch ? `${branch.city}, ${branch.address}` : 'No location added',
      branches: restaurant.branches.length,
      owner: owner ? `${owner.firstName || ''} ${owner.lastName || ''}`.trim() || owner.email : 'Unassigned',
      status: restaurant.status,
      added: restaurant.createdAt.toISOString().split('T')[0],
    };
  });

  return (
    <RestaurantsClient restaurants={formattedRestaurants} />
  );
}
