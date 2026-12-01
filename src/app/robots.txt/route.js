import { getSettings, absoluteUrl } from "@/libs/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const s = await getSettings();
  const lines = ["User-agent: *"];
  if (s.seo.siteIndexable === false) {
    lines.push("Disallow: /");
  } else {
    lines.push("Allow: /", "Disallow: /admin", "Disallow: /login", "Disallow: /api");
    if (s.seo.robotsTxtExtra?.trim()) lines.push("", s.seo.robotsTxtExtra.trim());
  }
  lines.push("", `Sitemap: ${absoluteUrl(s, "/sitemap.xml")}`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
