import { NextResponse } from "next/server";

// ---- Redirect manager: rules live in the DB, cached here for 60s per instance
let cache = { at: 0, map: new Map() };
const TTL = 60 * 1000;

async function getRedirects(origin) {
  if (Date.now() - cache.at < TTL) return cache.map;
  try {
    const res = await fetch(`${origin}/api/redirects/match`, { cache: "no-store" });
    const list = res.ok ? await res.json() : [];
    cache = { at: Date.now(), map: new Map(list.map((r) => [r.from, r])) };
  } catch (e) {
    cache = { at: Date.now() - TTL + 5000, map: cache.map }; // retry soon
  }
  return cache.map;
}

export async function middleware(request) {
  const path = request.nextUrl.pathname;
  const isAdminArea = path === "/admin" || path.startsWith("/admin/");

  // Public pages: apply admin-defined redirects
  if (!isAdminArea && path !== "/login") {
    const rules = await getRedirects(request.nextUrl.origin);
    const key = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
    const rule = rules.get(key);
    if (rule) {
      const target = /^https?:\/\//i.test(rule.to) ? rule.to : new URL(rule.to, request.url).toString();
      return NextResponse.redirect(target, rule.type === 302 ? 302 : 301);
    }
    return NextResponse.next();
  }

  // Admin area + login: gate on the refresh-token cookie
  const publicPath = path === "/login";
  const token = request.cookies.get("refreshToken")?.value || "";

  if (publicPath && token) {
    const wanted = request.nextUrl.searchParams.get("redirect") || "";
    // only same-site paths (blocks //evil.com and absolute URLs)
    const redirectTo = /^\/(?!\/)/.test(wanted) && !wanted.includes("\\") ? wanted : "/admin";
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }
  if (!publicPath && !token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", path);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

export const config = {
  // everything except API routes, Next internals and files with an extension
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
