import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/admin-session';
import DashboardShell from './DashboardShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!await currentAdmin()) redirect('/adminlogin');
  return <DashboardShell>{children}</DashboardShell>;
}
