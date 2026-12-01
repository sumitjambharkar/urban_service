"use client";
import { notFound } from "next/navigation";
import ContentEditor from "@/admin/ContentEditor";
import { CONTENT_CONFIG } from "@/admin/contentConfig";

export default function Page({ params }) {
  const cfg = CONTENT_CONFIG[params.type];
  if (!cfg) notFound();
  // "new" is handled by the editor itself; /admin/content/posts/new is served by this route.
  return <ContentEditor key={params.id} type={params.type} id={params.id} cfg={cfg} />;
}
