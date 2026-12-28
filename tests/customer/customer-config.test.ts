import { afterEach, describe, expect, it } from "vitest";
import { tableSearch } from "@/lib/customer-checkout";
import {
  DEFAULT_SUPABASE_URL,
  buildActiveTableStorageKey,
  buildSupabasePublicObjectUrl,
  escapeSqlLikePattern,
  extractQrToken,
  getSriLankaGreeting,
} from "@/lib/customer-config";

const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

afterEach(() => {
  if (originalSupabaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
  }
});

describe("extractQrToken", () => {
  it("extracts token from absolute and relative QR URLs", () => {
    expect(
      extractQrToken("https://qmenu.lk/le-bistro/menu?table=5&t=abc-123")
    ).toBe("abc-123");
    expect(extractQrToken("/le-bistro/menu?table=2&t=rel-token")).toBe("rel-token");
  });

  it("returns null for missing tokens or empty inputs", () => {
    expect(extractQrToken(null)).toBeNull();
    expect(extractQrToken(undefined)).toBeNull();
    expect(extractQrToken("")).toBeNull();
    expect(extractQrToken("https://qmenu.lk/le-bistro/menu?table=5")).toBeNull();
  });
});

describe("getSriLankaGreeting", () => {
  it("returns morning, afternoon, and evening greetings in Asia/Colombo (UTC+5:30)", () => {
    // 06:00 SLT = 00:30 UTC
    expect(getSriLankaGreeting(new Date("2026-01-01T00:30:00Z"))).toBe(
      "Good Morning"
    );
    // 11:59 SLT = 06:29 UTC
    expect(getSriLankaGreeting(new Date("2026-01-01T06:29:00Z"))).toBe(
      "Good Morning"
    );
    // 12:00 SLT = 06:30 UTC
    expect(getSriLankaGreeting(new Date("2026-01-01T06:30:00Z"))).toBe(
      "Good Afternoon"
    );
    // 16:59 SLT = 11:29 UTC
    expect(getSriLankaGreeting(new Date("2026-01-01T11:29:00Z"))).toBe(
      "Good Afternoon"
    );
    // 17:00 SLT = 11:30 UTC
    expect(getSriLankaGreeting(new Date("2026-01-01T11:30:00Z"))).toBe(
      "Good Evening"
    );
    // 04:59 SLT = 23:29 UTC previous day
    expect(getSriLankaGreeting(new Date("2026-01-01T23:29:00Z"))).toBe(
      "Good Evening"
    );
  });
});

describe("escapeSqlLikePattern", () => {
  it("escapes %, _, and \\ characters", () => {
    expect(escapeSqlLikePattern("bistro_1%\\test")).toBe("bistro\\_1\\%\\\\test");
    expect(escapeSqlLikePattern("le-bistro")).toBe("le-bistro");
  });
});

describe("buildActiveTableStorageKey", () => {
  it("namespaces active table cache keys by restaurant ID", () => {
    expect(buildActiveTableStorageKey("le-bistro")).toBe(
      "qmenu_active_table_le-bistro"
    );
  });
});

describe("buildSupabasePublicObjectUrl", () => {
  it("uses env var without trailing slash and normalizes leading slash in path", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://custom.supabase.co///";
    expect(
      buildSupabasePublicObjectUrl("banners", "/le-bistro/banner-offer.jpg")
    ).toBe(
      "https://custom.supabase.co/storage/v1/object/public/banners/le-bistro/banner-offer.jpg"
    );
  });

  it("falls back to the default Supabase project URL when unset", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(
      buildSupabasePublicObjectUrl("menu-images", "items/le-bistro/kottu.jpg")
    ).toBe(
      `${DEFAULT_SUPABASE_URL}/storage/v1/object/public/menu-images/items/le-bistro/kottu.jpg`
    );
  });
});

describe("tableSearch", () => {
  it("preserves only table and t parameters", () => {
    const params = new URLSearchParams({
      table: "4",
      t: "secret-qr",
      utm: "ignore-me",
    });
    expect(tableSearch(params)).toBe("?table=4&t=secret-qr");
    expect(tableSearch(new URLSearchParams())).toBe("");
  });
});
