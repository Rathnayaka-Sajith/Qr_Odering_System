import React from "react";
import RestaurantDetailsClient from "./RestaurantDetailsClient";

export default async function RestaurantDetailsPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolvedParams = await params;
  return <RestaurantDetailsClient initialId={resolvedParams.id} />;
}
