"use client";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ContentList from "@/admin/ContentList";
import { CONTENT_CONFIG } from "@/admin/contentConfig";

export default function Page({ params }) {
  const cfg = CONTENT_CONFIG[params.type];
  if (!cfg) notFound();
  return (
    <Suspense fallback={null}>
      <ContentList type={params.type} {...cfg} />
    </Suspense>
  );
}
