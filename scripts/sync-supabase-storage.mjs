/**
 * Uploads local meal and banner images to Supabase Storage buckets and updates
 * `MenuItem.ImageURL` records for the target restaurant.
 *
 * Usage: `node scripts/sync-supabase-storage.mjs [restaurantId]`
 * Or set `SEED_RESTAURANT_ID` in `.env.local` (defaults to `"le-bistro"`).
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import pg from "pg";

dotenv.config({ path: ".env.local" });
dotenv.config();

const DEFAULT_SUPABASE_URL = "https://lambfeiqtmkkpkzqniub.supabase.co";
const targetRestaurantId =
  process.argv[2]?.trim() ||
  process.env.SEED_RESTAURANT_ID?.trim() ||
  "le-bistro";
const supabaseUrl = (
  process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
).replace(/\/$/, "");
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const databaseUrl = process.env.DATABASE_URL;

if (!supabaseKey || /placeholder|paste-your|your-service/i.test(supabaseKey)) {
  console.error(
    [
      "Missing SUPABASE_SERVICE_ROLE_KEY.",
      "Add these lines to .env.local (do not commit .env.local):",
      `  NEXT_PUBLIC_SUPABASE_URL="${supabaseUrl}"`,
      '  SUPABASE_SERVICE_ROLE_KEY="<your-supabase-service-role-or-secret-key>"',
    ].join("\n")
  );
  process.exit(1);
}

if (!databaseUrl) {
  console.error("Missing DATABASE_URL in .env / .env.local.");
  process.exit(1);
}

const MEAL_ITEM_FILES = [
  { itemId: "ITEM-1", file: "kottu-roti.jpg" },
  { itemId: "ITEM-2", file: "hoppers.jpg" },
  { itemId: "ITEM-3", file: "kiribath.jpg" },
  { itemId: "ITEM-4", file: "lamprais.jpg" },
  { itemId: "ITEM-5", file: "string-hoppers.jpg" },
  { itemId: "ITEM-6", file: "watalappam.jpg" },
  { itemId: "ITEM-7", file: "pol-sambol.jpg" },
  { itemId: "ITEM-8", file: "chicken-curry.jpg" },
  { itemId: "ITEM-9", file: "dhal-curry.jpg" },
  { itemId: "ITEM-10", file: "parippu-vada.jpg" },
  { itemId: "ITEM-11", file: "fish-curry.jpg" },
  { itemId: "ITEM-12", file: "rice-and-curry.jpg" },
];

const BANNER_FILES = [
  "banner-offer.jpg",
  "banner-ribs.jpg",
  "banner-pizza.jpg",
];

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".avif") return "image/avif";
  return "image/jpeg";
}

async function uploadToBucket(bucket, objectPath, localFilePath) {
  const bytes = fs.readFileSync(localFilePath);
  const mime = getMimeType(localFilePath);

  const res = await fetch(
    `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
    {
      method: "POST",
      headers: {
        ...(supabaseKey.startsWith("sb_secret_")
          ? {}
          : { Authorization: `Bearer ${supabaseKey}` }),
        apikey: supabaseKey,
        "Content-Type": mime,
        "x-upsert": "true",
      },
      body: bytes,
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `Upload failed for ${bucket}/${objectPath} (HTTP ${res.status}): ${body}`
    );
  }

  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
}

async function main() {
  const pool = new pg.Pool({ connectionString: databaseUrl });

  try {
    console.log(`1) Uploading ${targetRestaurantId} meal images to 'menu-images' bucket...`);
    for (const entry of MEAL_ITEM_FILES) {
      const localPath = path.join(
        process.cwd(),
        "public",
        "images",
        "meals",
        entry.file
      );
      if (!fs.existsSync(localPath)) {
        console.warn(`   Skipping missing file: ${localPath}`);
        continue;
      }

      const objectPath = `items/${targetRestaurantId}/${entry.file}`;
      const publicUrl = await uploadToBucket(
        "menu-images",
        objectPath,
        localPath
      );

      await pool.query(
        'UPDATE "MenuItem" SET "ImageURL" = $1 WHERE "ItemID" = $2 AND "RestaurantID" = $3',
        [publicUrl, entry.itemId, targetRestaurantId]
      );
      console.log(`   ✔ ${entry.itemId} -> ${publicUrl}`);
    }

    console.log("\n2) Uploading banner images to 'banners' bucket...");
    for (const file of BANNER_FILES) {
      const localPath = path.join(
        process.cwd(),
        "public",
        "images",
        "banners",
        file
      );
      if (!fs.existsSync(localPath)) {
        console.warn(`   Skipping missing banner: ${localPath}`);
        continue;
      }

      const objectPath = `${targetRestaurantId}/${file}`;
      const publicUrl = await uploadToBucket("banners", objectPath, localPath);
      console.log(`   ✔ ${file} -> ${publicUrl}`);
    }

    console.log(`\nDone! All ${targetRestaurantId} meal images and banners are now in Supabase Storage.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Sync failed:", err.message);
  process.exit(1);
});
