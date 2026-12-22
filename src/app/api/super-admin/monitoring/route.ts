import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export async function GET() {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - start;

    const [auditLogs, posSyncs, complaints, restaurants] = await Promise.all([
      prisma.auditLog.findMany({
        take: 25,
        orderBy: { createdAt: "desc" },
      }),
      prisma.pOS_Sync.findMany({
        take: 25,
        orderBy: { SyncTimeStamp: "desc" },
      }),
      prisma.complaint.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.restaurant.findMany({
        select: { RestaurantID: true, Name: true },
        orderBy: { Name: "asc" },
      }),
    ]);

    const alerts: {
      id: string;
      type: "info" | "warning" | "error";
      msg: string;
      service: string;
      time: string;
      timestamp: number;
    }[] = [
      {
        id: `health-${Date.now()}`,
        type: latencyMs > 500 ? "warning" : "info",
        msg:
          latencyMs > 500
            ? `High PostgreSQL query latency detected (${latencyMs}ms).`
            : `PostgreSQL database connection healthy (${latencyMs}ms).`,
        service: "Database",
        time: "Just now",
        timestamp: Date.now(),
      },
    ];

    for (const log of auditLogs) {
      const actionUpper = log.action.toUpperCase();
      let type: "info" | "warning" | "error" = "info";
      if (actionUpper.includes("ERROR") || actionUpper.includes("FAIL") || actionUpper.includes("DELETE")) {
        type = "error";
      } else if (actionUpper.includes("WARN") || actionUpper.includes("DEACTIVATE") || actionUpper.includes("UPDATE")) {
        type = "warning";
      }
      alerts.push({
        id: `audit-${log.id}`,
        type,
        msg: log.details || log.action,
        service: log.restaurantId ? "Restaurant" : "System",
        time: formatRelativeTime(log.createdAt),
        timestamp: log.createdAt.getTime(),
      });
    }

    for (const sync of posSyncs) {
      let type: "info" | "warning" | "error" = "info";
      if (sync.SyncStatus === "FAILED") type = "error";
      else if (sync.SyncStatus === "RETRYING" || sync.SyncStatus === "PENDING") type = "warning";
      alerts.push({
        id: `sync-${sync.SyncID}`,
        type,
        msg:
          sync.ErrorMessage ||
          `POS sync ${sync.SyncStatus.toLowerCase()} for Bill #${sync.BillID}.`,
        service: "POS Integration",
        time: formatRelativeTime(sync.SyncTimeStamp),
        timestamp: sync.SyncTimeStamp.getTime(),
      });
    }

    alerts.sort((a, b) => b.timestamp - a.timestamp);

    const formattedComplaints = complaints.map((c) => ({
      id: c.id,
      ticketCode: c.ticketCode,
      restaurantId: c.restaurantId,
      restaurant: c.restaurantName,
      subject: c.subject,
      description: c.description || "",
      priority: c.priority,
      status: c.status,
      date: c.createdAt.toISOString(),
    }));

    return NextResponse.json({
      alerts,
      complaints: formattedComplaints,
      restaurants,
      health: {
        dbConnected: true,
        latencyMs,
        checkedAt: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load monitoring data";
    return NextResponse.json(
      {
        error: message,
        alerts: [
          {
            id: `db-err-${Date.now()}`,
            type: "error",
            msg: `Database connection error: ${message}`,
            service: "Database",
            time: "Just now",
            timestamp: Date.now(),
          },
        ],
        complaints: [],
        restaurants: [],
        health: { dbConnected: false, latencyMs: 0, checkedAt: new Date().toISOString() },
      },
      { status: 500 }
    );
  }
}
