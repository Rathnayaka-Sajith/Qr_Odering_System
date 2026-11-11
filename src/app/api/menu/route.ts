import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const items = await prisma.menuItem.findMany({
      include: {
        Tags: {
          include: { Tag: true },
        },
      },
    });
    return NextResponse.json({ count: items.length, items });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}