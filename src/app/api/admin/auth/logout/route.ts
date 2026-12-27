import { endSession } from '@/lib/admin-session';

export async function POST() {
  await endSession();
  return new Response(null, { status: 204 });
}
