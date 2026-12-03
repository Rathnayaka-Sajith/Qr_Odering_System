import { currentAdmin, unauthorized } from '@/lib/admin-session';
import { NextRequest, NextResponse } from 'next/server';

const BUCKET_NAME = 'menu-images';

export async function POST(request: NextRequest) {
  try {
    const admin = await currentAdmin();
    if (!admin) return unauthorized();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !supabaseKey || /placeholder|paste-your|your-service/i.test(supabaseKey)) {
      return NextResponse.json(
        {
          error:
            'Supabase Storage is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.local.',
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file uploaded.' }, { status: 400 });
    }

    if (!file.size || file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Choose a JPEG or PNG image up to 5 MB.' }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const png = bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
    const jpeg = bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
    if (!png && !jpeg) {
      return NextResponse.json({ error: 'Choose a JPEG or PNG image.' }, { status: 415 });
    }
    const objectPath = `items/${encodeURIComponent(admin.RestaurantID)}/${crypto.randomUUID()}.${png ? 'png' : 'jpg'}`;
    const cleanBaseUrl = supabaseUrl.replace(/\/$/, '');

    const uploadRes = await fetch(
      `${cleanBaseUrl}/storage/v1/object/${BUCKET_NAME}/${objectPath}`,
      {
        method: 'POST',
        headers: {
          ...(supabaseKey.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${supabaseKey}` }),
          apikey: supabaseKey,
          'Content-Type': png ? 'image/png' : 'image/jpeg',
        },
        redirect: 'error',
        body: bytes,
      }
    );

    if (!uploadRes.ok) {
      return NextResponse.json(
        { error: 'Menu image upload failed. Check the Storage key and bucket settings.' },
        { status: 502 }
      );
    }

    const publicUrl = `${cleanBaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`;
    return NextResponse.json({ url: publicUrl }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Image upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
