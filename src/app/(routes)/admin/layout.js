import AdminShell from "@/admin/AdminShell";

export const metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function Layout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
