import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-session';
import { prisma } from '@/lib/prisma';
import DashboardShell, { AdminThemeColors } from './DashboardShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  if (!admin) redirect('/adminlogin');

  let theme: AdminThemeColors | null = null;
  try {
    const dbTheme = await prisma.restaurantTheme.findFirst({
      where: { restaurantId: admin.RestaurantID },
      orderBy: { updatedAt: 'desc' },
    });
    if (dbTheme) {
      theme = {
        primary: dbTheme.adminPrimaryColor || '#1E3A8A',
        secondary: dbTheme.adminSecondaryColor || '#1E40AF',
        accent: dbTheme.adminAccentColor || '#3B82F6',
      };
    }
  } catch {
    // Fallback to default theme if DB query fails
  }

  return (
    <DashboardShell adminName={admin.Name} adminEmail={admin.Email} theme={theme}>
      {children}
    </DashboardShell>
  );
}
