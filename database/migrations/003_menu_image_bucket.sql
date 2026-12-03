-- Supabase Storage bucket setup. Menu images are publicly readable.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('menu-images', 'menu-images', true, 5242880, ARRAY['image/jpeg','image/png'])
ON CONFLICT (id) DO NOTHING;
