import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-session';
import DashboardShell from './DashboardShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  if (!admin) redirect('/adminlogin');
  return <DashboardShell adminName={admin.Name} adminEmail={admin.Email}>{children}</DashboardShell>;
}
