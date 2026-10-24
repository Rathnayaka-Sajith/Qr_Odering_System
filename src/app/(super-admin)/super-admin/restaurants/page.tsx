import React from 'react';
import RestaurantsClient from './RestaurantsClient';

export default async function RestaurantsPage() {
  // Hardcoded dummy data for pure frontend operation
  const formattedRestaurants = [
    {
      id: 'mock-1',
      name: 'The Rustic Spoon',
      location: 'New York, 123 Main St',
      branches: 2,
      owner: 'John Doe',
      status: 'ACTIVE',
      posType: 'MOCK_POS',
      added: '2023-10-25',
    },
    {
      id: 'mock-2',
      name: 'Sushi Zen',
      location: 'San Francisco, 456 Market St',
      branches: 1,
      owner: 'Jane Smith',
      status: 'INACTIVE',
      posType: 'CLOUD_POS',
      added: '2023-11-02',
    }
  ];

  return (
    <RestaurantsClient restaurants={formattedRestaurants} />
  );
}
