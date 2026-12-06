import { currentAdmin, unauthorized, validAdminPassword, startSession } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();

    return NextResponse.json({
      profile: {
        adminId: admin.AdminID,
        restaurantId: admin.RestaurantID,
        name: admin.Name,
        email: admin.Email,
        role: admin.Role,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load profile';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const admin = await currentAdmin();
    if (!admin) return unauthorized();

    // Password change request
    if (body.newPassword) {
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (!validAdminPassword(newPassword)) {
        return NextResponse.json(
          { error: 'New password must be at least 8 characters and at most 72 bytes.' },
          { status: 400 }
        );
      }

      if (!await bcrypt.compare(currentPassword, admin.Password)) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
      }
      const hash = await bcrypt.hash(newPassword, 12);
      await prisma.$transaction([
        prisma.restaurantAdmin.update({
          where: { AdminID: admin.AdminID, Password: admin.Password }, data: { Password: hash },
        }),
        prisma.adminSession.deleteMany({ where: { AdminID: admin.AdminID } }),
      ]);
      await startSession(admin.AdminID);
      return NextResponse.json({ updated: true, passwordChanged: true });
    }

    // Profile info update
    const updated = await prisma.restaurantAdmin.update({
      where: { AdminID: admin.AdminID },
      data: {
        ...(body.name ? { Name: String(body.name).trim() } : {}),
        ...(body.email ? { Email: String(body.email).trim() } : {}),
      },
      select: {
        AdminID: true,
        RestaurantID: true,
        Name: true,
        Email: true,
        Role: true,
      },
    });

    return NextResponse.json({
      updated: true,
      profile: {
        adminId: updated.AdminID,
        restaurantId: updated.RestaurantID,
        name: updated.Name,
        email: updated.Email,
        role: updated.Role,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update profile';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
