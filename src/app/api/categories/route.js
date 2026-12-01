import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Category from "@/model/Category";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import { authorize, fail } from "@/libs/guard";
import { makeSlug, revalidateSite } from "@/libs/cms";

export const dynamic = "force-dynamic";

// GET ?type=posts|services  (admin only; the public site queries the DB directly)
export async function GET(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const type = new URL(request.url).searchParams.get("type");
  const categories = await Category.find(type ? { type } : {}).sort({ name: 1 }).lean();

  // usage counts
  const withCounts = await Promise.all(
    categories.map(async (c) => {
      const Model = c.type === "services" ? Service : Blog;
      return { ...c, count: await Model.countDocuments({ categories: c.slug, status: { $ne: "trash" } }) };
    })
  );
  return NextResponse.json(withCounts);
}

export async function POST(request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  await connectDatabase();
  const { name, slug, description, type = "posts", seoTitle, seoDescription } = await request.json();
  if (!name?.trim()) return fail("Name is required.");
  if (!["posts", "services"].includes(type)) return fail("Invalid type.");
  const finalSlug = makeSlug(slug || name);
  if (await Category.exists({ type, slug: finalSlug })) return fail("A category with this slug already exists.");
  const category = await Category.create({ name: name.trim(), slug: finalSlug, description, type, seoTitle, seoDescription });
  revalidateSite();
  return NextResponse.json({ data: category });
}
