import React from 'react';
import RestaurantsClient from './RestaurantsClient';

export default async function RestaurantsPage() {
  // Hardcoded dummy data for pure frontend operation
  const formattedRestaurants = [
    {
      id: "res-001",
      name: "Burger King",
      location: "New York, NY, 123 Broadway",
      branches: 12,
      owner: "John Smith",
      status: "ACTIVE",
      added: "2023-10-15",
    },
    {
      id: "res-002",
      name: "Pizza Hut",
      location: "Chicago, IL, 456 Michigan Ave",
      branches: 8,
      owner: "Jane Doe",
      status: "ACTIVE",
      added: "2023-11-02",
    },
    {
      id: "res-003",
      name: "Taco Bell",
      location: "Los Angeles, CA, 789 Sunset Blvd",
      branches: 15,
      owner: "Mike Johnson",
      status: "PENDING",
      added: "2023-12-05",
    },
    {
      id: "res-004",
      name: "Subway",
      location: "Houston, TX, 321 Main St",
      branches: 22,
      owner: "Sarah Williams",
      status: "INACTIVE",
      added: "2024-01-20",
    },
  ];

  return (
    <RestaurantsClient restaurants={formattedRestaurants} />
  );
}
