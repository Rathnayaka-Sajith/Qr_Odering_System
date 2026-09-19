import React from "react";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Store, User, Palette, Building, CreditCard } from "lucide-react";

export default async function RestaurantDetailsPage({ params }: { params: { id: string } }) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: params.id },
    include: {
      users: true,
      branches: true,
      theme: true,
      posConnection: true,
    }
  });

  if (!restaurant) {
    notFound();
  }

  const admin = restaurant.users.find(u => u.role === "RESTAURANT_MANAGER");
  const branch = restaurant.branches[0];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/super-admin/restaurants" className="p-2 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{restaurant.name}</h2>
          <p className="text-gray-500 dark:text-gray-400">ID: {restaurant.restaurantCode} • Status: <span className="font-semibold text-green-600 dark:text-green-400">{restaurant.status}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Restaurant Info */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
            <Store className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold">Restaurant Information</h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500 dark:text-gray-400">Name</p>
              <p className="font-medium dark:text-gray-200">{restaurant.name}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400">Slug</p>
              <p className="font-medium dark:text-gray-200">{restaurant.slug}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400">Email</p>
              <p className="font-medium dark:text-gray-200">{restaurant.email || "-"}</p>
            </div>
            <div>
              <p className="text-gray-500 dark:text-gray-400">Phone</p>
              <p className="font-medium dark:text-gray-200">{restaurant.phone || "-"}</p>
            </div>
          </div>
        </div>

        {/* Admin Info */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
            <User className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold">Primary Admin</h3>
          </div>
          {admin ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 dark:text-gray-400">Name</p>
                <p className="font-medium dark:text-gray-200">{admin.firstName} {admin.lastName}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">Username</p>
                <p className="font-medium dark:text-gray-200">{admin.username}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">Email</p>
                <p className="font-medium dark:text-gray-200">{admin.email}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">Password Changed</p>
                <p className="font-medium dark:text-gray-200">{admin.mustChangePassword ? "No (Pending)" : "Yes"}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No admin assigned.</p>
          )}
        </div>

        {/* Branch Info */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
            <Building className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold">Initial Branch</h3>
          </div>
          {branch ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 dark:text-gray-400">Branch Name</p>
                <p className="font-medium dark:text-gray-200">{branch.name}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">City</p>
                <p className="font-medium dark:text-gray-200">{branch.city}</p>
              </div>
              <div className="col-span-2">
                <p className="text-gray-500 dark:text-gray-400">Address</p>
                <p className="font-medium dark:text-gray-200">{branch.address}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No branch configured.</p>
          )}
        </div>

        {/* POS Info */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-4">
          <div className="flex items-center gap-2 mb-4 text-gray-900 dark:text-white">
            <CreditCard className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold">POS Integration</h3>
          </div>
          {restaurant.posConnection ? (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 dark:text-gray-400">Type</p>
                <p className="font-medium dark:text-gray-200">{restaurant.posConnection.type}</p>
              </div>
              <div>
                <p className="text-gray-500 dark:text-gray-400">Status</p>
                <p className="font-medium dark:text-gray-200">{restaurant.posConnection.status}</p>
              </div>
              {restaurant.posConnection.type !== "MOCK_POS" && (
                <div className="col-span-2">
                  <p className="text-gray-500 dark:text-gray-400">API URL</p>
                  <p className="font-medium dark:text-gray-200">{restaurant.posConnection.apiUrl || "-"}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">POS not configured.</p>
          )}
        </div>
      </div>
    </div>
  );
}
