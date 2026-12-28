"use client";

import { useEffect, useState } from "react";
import {
  buildActiveTableStorageKey,
  extractQrToken,
  safeParseJson,
} from "@/lib/customer-config";

interface CachedTable {
  tableId?: string;
  tableNumber?: number | string;
  qrCodeString?: string | null;
}

interface CustomerRestaurantResponse {
  restaurant?: {
    name?: string;
  };
  activeTable?: CachedTable | null;
}

interface UseActiveTableOptions {
  restaurantId: string;
  urlTable: string | null;
  urlToken: string | null;
  urlQuery: string;
  /** When true, always fetches restaurant details even when `urlTable` is present. */
  fetchRestaurantName?: boolean;
}

/**
 * Resolves the active table number, QR verification token, and optional
 * restaurant name from URL query params, `sessionStorage`, or the
 * `/api/customer-restaurant` endpoint.
 */
export function useActiveTable({
  restaurantId,
  urlTable,
  urlToken,
  urlQuery,
  fetchRestaurantName = false,
}: UseActiveTableOptions) {
  const [fallbackTable, setFallbackTable] = useState<string | null>(null);
  const [fallbackToken, setFallbackToken] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState("");

  useEffect(() => {
    if (!restaurantId) return;
    if (urlTable && !fetchRestaurantName) return;

    const controller = new AbortController();

    async function resolve() {
      await Promise.resolve();
      if (controller.signal.aborted) return;

      if (!urlTable) {
        try {
          const cached = sessionStorage.getItem(
            buildActiveTableStorageKey(restaurantId)
          );
          if (cached) {
            const parsed = JSON.parse(cached) as CachedTable;
            if (parsed?.tableNumber != null && !controller.signal.aborted) {
              setFallbackTable(String(parsed.tableNumber));
              setFallbackToken(extractQrToken(parsed.qrCodeString));
              if (!fetchRestaurantName) return;
            }
          }
        } catch {
          // Ignore storage errors and fall back to API lookup.
        }
      }

      try {
        const restParams = new URLSearchParams({ restaurantId });
        if (urlTable) restParams.set("table", urlTable);

        const res = await fetch(
          `/api/customer-restaurant?${restParams.toString()}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;

        const data = await safeParseJson<CustomerRestaurantResponse>(res);
        if (controller.signal.aborted || !data) return;

        if (data.restaurant?.name) {
          setRestaurantName(data.restaurant.name);
        }

        if (!urlTable && data.activeTable?.tableNumber != null) {
          setFallbackTable(String(data.activeTable.tableNumber));
          setFallbackToken(extractQrToken(data.activeTable.qrCodeString));
          try {
            sessionStorage.setItem(
              buildActiveTableStorageKey(restaurantId),
              JSON.stringify(data.activeTable)
            );
          } catch {
            // Ignore storage errors.
          }
        }
      } catch {
        // Keep current fallback state on transient network errors.
      }
    }

    void resolve();

    return () => controller.abort();
  }, [restaurantId, urlTable, fetchRestaurantName]);

  const resolvedTable = urlTable ?? fallbackTable;
  const resolvedToken = urlTable ? urlToken : fallbackToken;

  const effectiveQuery = (() => {
    if (urlQuery) return urlQuery;
    if (!resolvedTable) return "";
    const qs = new URLSearchParams({ table: resolvedTable });
    if (resolvedToken) qs.set("t", resolvedToken);
    return `?${qs.toString()}`;
  })();

  return {
    resolvedTable,
    resolvedToken,
    restaurantName,
    effectiveQuery,
  };
}
