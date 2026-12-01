"use client";
import { usePathname } from "next/navigation";

// Hides the public header/nav/footer on admin and login screens.
export default function SiteChrome({ top, bottom, children }) {
  const pathname = usePathname() || "";
  const bare = pathname.startsWith("/admin") || pathname === "/login";
  return (
    <>
      {!bare && top}
      {children}
      {!bare && bottom}
    </>
  );
}
