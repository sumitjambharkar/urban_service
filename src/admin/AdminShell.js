"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import api from "@/libs/api";
import { clearAccessToken } from "@/libs/authClient";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ArticleIcon from "@mui/icons-material/Article";
import HandymanIcon from "@mui/icons-material/Handyman";
import DescriptionIcon from "@mui/icons-material/Description";
import CategoryIcon from "@mui/icons-material/Category";
import PermMediaIcon from "@mui/icons-material/PermMedia";
import HomeIcon from "@mui/icons-material/Home";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import AppsIcon from "@mui/icons-material/Apps";
import CollectionsIcon from "@mui/icons-material/Collections";
import MailIcon from "@mui/icons-material/Mail";
import SearchIcon from "@mui/icons-material/Search";
import PeopleIcon from "@mui/icons-material/People";
import SettingsIcon from "@mui/icons-material/Settings";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import MenuIcon from "@mui/icons-material/Menu";
import PaletteIcon from "@mui/icons-material/Palette";

const AdminContext = createContext({ user: null, unread: 0, refreshUnread: () => {} });
export const useAdmin = () => useContext(AdminContext);

const NAV = [
  { href: "/admin", label: "Dashboard", icon: DashboardIcon, exact: true },
  { group: "Content" },
  { href: "/admin/content/posts", label: "Posts", icon: ArticleIcon },
  { href: "/admin/content/services", label: "Service Posts", icon: HandymanIcon },
  { href: "/admin/content/pages", label: "Pages", icon: DescriptionIcon },
  { href: "/admin/categories", label: "Categories", icon: CategoryIcon },
  { href: "/admin/media", label: "Media Library", icon: PermMediaIcon },
  { group: "Appearance" },
  { href: "/admin/appearance", label: "Appearance", icon: PaletteIcon, adminOnly: true },
  { href: "/admin/homepage", label: "Homepage & About", icon: HomeIcon },
  { href: "/admin/menus", label: "Menus & Footer", icon: MenuBookIcon },
  { href: "/admin/service-tiles", label: "Service Tiles", icon: AppsIcon },
  { href: "/admin/gallery", label: "Gallery", icon: CollectionsIcon },
  { group: "Engagement" },
  { href: "/admin/messages", label: "Messages", icon: MailIcon, badge: true },
  { group: "Optimization" },
  { href: "/admin/seo", label: "SEO & Redirects", icon: SearchIcon, adminOnly: true },
  { group: "System" },
  { href: "/admin/users", label: "Users", icon: PeopleIcon, adminOnly: true },
  { href: "/admin/settings", label: "Site Settings", icon: SettingsIcon, adminOnly: true },
  { href: "/admin/profile", label: "My Profile", icon: PersonIcon },
];

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const refreshUnread = useCallback(
    () => api.get("/api/messages", { params: { status: "new" } }).then((r) => setUnread(r.data.unread)).catch(() => {}),
    []
  );

  useEffect(() => {
    api.get("/api/user")
      .then((r) => { setUser(r.data.data); refreshUnread(); })
      .catch(() => {
        clearAccessToken();
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`;
      });
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!user) return;
    try {
      const left = sessionStorage.getItem("recoveryCodeUsed");
      if (left !== null) {
        sessionStorage.removeItem("recoveryCodeUsed");
        import("./ui").then(({ notify }) => notify(`You signed in with a recovery code. ${left} left — generate new ones in My Profile.`, "warning"));
      }
    } catch (e) { /* storage unavailable */ }
  }, [user]);

  const logout = async () => {
    try { await api.get("/api/logout"); } catch (e) { /* ignore */ }
    clearAccessToken();
    window.location.href = "/login";
  };

  if (!user) return <div className="flex min-h-screen items-center justify-center bg-[#f4f5f7] text-sm text-ink-soft">Loading admin…</div>;

  const isActive = (item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));
  const items = NAV.filter((n) => !n.adminOnly || user.isAdmin);

  return (
    <AdminContext.Provider value={{ user, unread, refreshUnread }}>
      <div className="min-h-screen bg-[#f4f5f7]">
        <header className="sticky top-0 z-40 flex items-center justify-between bg-navy-deep px-4 py-3 text-white lg:hidden">
          <button onClick={() => setOpen(!open)} aria-label="Menu"><MenuIcon /></button>
          <span className="font-heading text-lg">Admin</span>
          <Link href="/" target="_blank" className="text-white/80"><OpenInNewIcon fontSize="small" /></Link>
        </header>
        <aside className={`fixed bottom-0 left-0 top-0 z-50 w-[250px] overflow-y-auto bg-navy-deep text-white/80 transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="px-5 pb-3 pt-5">
            <Link href="/admin" className="font-heading text-[22px] font-bold text-white no-underline">Chandelite <span className="text-gold">CMS</span></Link>
          </div>
          <nav className="px-3 pb-6">
            {items.map((item, i) =>
              item.group ? (
                <p key={item.group + i} className="mb-1 mt-5 px-3 text-[11px] font-bold uppercase tracking-[1.4px] text-white/40">{item.group}</p>
              ) : (
                <Link key={item.href} href={item.href}
                  className={`mb-0.5 flex items-center gap-3 rounded-s px-3 py-2 text-sm no-underline transition ${isActive(item) ? "bg-gold/20 font-semibold text-gold" : "text-white/75 hover:bg-white/10 hover:text-white"}`}>
                  <item.icon fontSize="small" />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && unread > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-navy">{unread}</span>}
                </Link>
              )
            )}
            <a href="/" target="_blank" rel="noreferrer" className="mt-5 flex items-center gap-3 rounded-s px-3 py-2 text-sm text-white/75 no-underline hover:bg-white/10">
              <OpenInNewIcon fontSize="small" /> View website
            </a>
            <button onClick={logout} className="flex w-full items-center gap-3 rounded-s px-3 py-2 text-left text-sm text-white/75 hover:bg-white/10">
              <LogoutIcon fontSize="small" /> Sign out
            </button>
          </nav>
          <div className="border-t border-white/10 px-5 py-3 text-xs text-white/50">
            {user.name || user.email}
            <br />
            <span className="uppercase tracking-wide">{user.role}</span>
          </div>
        </aside>
        {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
        <main className="px-4 py-6 lg:ml-[250px] lg:px-8 lg:py-8">{children}</main>
      </div>
    </AdminContext.Provider>
  );
}
