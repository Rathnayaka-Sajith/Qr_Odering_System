import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      where: { role: "SUPER_ADMIN" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    const formatted = users.map((u) => ({
      id: u.id,
      name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || u.email,
      email: u.email,
      role: u.role === "SUPER_ADMIN" ? "Super Admin" : u.role,
      createdAt: u.createdAt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    }));

    return NextResponse.json({ users: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load Super Admins";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "A user with this email is already registered." },
        { status: 409 }
      );
    }

    const [firstName, ...rest] = name.split(/\s+/);
    const lastName = rest.join(" ") || null;
    const hashedPassword = await bcrypt.hash(password, 10);

    const created = await prisma.user.create({
      data: {
        email,
        firstName,
        lastName,
        password: hashedPassword,
        role: "SUPER_ADMIN",
        mustChangePassword: false,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_SUPER_ADMIN",
        actorId: created.id,
        details: `Registered Super Admin ${created.email}`,
      },
    });

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: [created.firstName, created.lastName].filter(Boolean).join(" ") || created.email,
          email: created.email,
          role: "Super Admin",
          createdAt: created.createdAt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to register Super Admin";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
