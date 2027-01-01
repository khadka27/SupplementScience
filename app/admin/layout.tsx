import "@/styles/admin-design-system.css";
import { AdminThemeProvider } from "@/components/admin/AdminThemeProvider";

export const dynamic = "force-dynamic";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminThemeProvider>{children}</AdminThemeProvider>;
}
