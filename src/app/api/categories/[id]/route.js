import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDatabase from "@/libs/database";
import Category from "@/model/Category";
import Blog from "@/model/Blog";
import Service from "@/model/Service";
import { authorize, fail } from "@/libs/guard";
import { makeSlug, revalidateSite } from "@/libs/cms";

export const dynamic = "force-dynamic";

export async function PUT(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const category = await Category.findById(params.id);
  if (!category) return fail("Not found", 404);

  const { name, slug, description, seoTitle, seoDescription } = await request.json();
  if (name !== undefined && !name.trim()) return fail("Name is required.");
  const oldSlug = category.slug;
  if (name !== undefined) category.name = name.trim();
  if (description !== undefined) category.description = description;
  if (seoTitle !== undefined) category.seoTitle = seoTitle;
  if (seoDescription !== undefined) category.seoDescription = seoDescription;
  if (slug !== undefined) {
    const next = makeSlug(slug || category.name);
    if (next !== oldSlug && (await Category.exists({ type: category.type, slug: next }))) {
      return fail("A category with this slug already exists.");
    }
    category.slug = next;
  }
  await category.save();

  // keep posts pointing at the renamed slug
  if (category.slug !== oldSlug) {
    const Model = category.type === "services" ? Service : Blog;
    await Model.updateMany({ categories: oldSlug }, { $set: { "categories.$[c]": category.slug } }, { arrayFilters: [{ c: oldSlug }] });
  }
  revalidateSite();
  return NextResponse.json({ data: category });
}

export async function DELETE(request, { params }) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (!mongoose.isValidObjectId(params.id)) return fail("Invalid id");
  await connectDatabase();
  const category = await Category.findByIdAndDelete(params.id);
  if (category) {
    const Model = category.type === "services" ? Service : Blog;
    await Model.updateMany({ categories: category.slug }, { $pull: { categories: category.slug } });
  }
  revalidateSite();
  return NextResponse.json({ ok: true });
}
