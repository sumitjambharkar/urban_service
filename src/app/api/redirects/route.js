import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Redirect from "@/model/Redirect";
import { authorize, fail } from "@/libs/guard";

export const dynamic = "force-dynamic";

const normalizePath = (p = "") => {
  let v = String(p).trim();
  if (!v) return v;
  if (!/^https?:\/\//i.test(v) && !v.startsWith("/")) v = `/${v}`;
  if (v.length > 1 && v.endsWith("/") && !/^https?:\/\//i.test(v)) v = v.slice(0, -1);
  return v;
};

export async function GET(request) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  await connectDatabase();
  return NextResponse.json(await Redirect.find().sort({ createdAt: -1 }).lean());
}

export async function POST(request) {
  const auth = await authorize(request, { admin: true });
  if (auth.error) return auth.error;
  await connectDatabase();
  const body = await request.json();
  const from = normalizePath(body.from);
  const to = normalizePath(body.to);
  if (!from || !to) return fail("Both 'from' and 'to' are required.");
  if (from.startsWith("http")) return fail("'From' must be a path on this site, e.g. /old-page.");
  if (from === to) return fail("'From' and 'to' must be different.");
  if (/^\/(admin|api|login)(\/|$)/.test(from)) return fail("That path can't be redirected.");
  if (await Redirect.exists({ from })) return fail("A redirect from this path already exists.");
  const doc = await Redirect.create({
    from,
    to,
    type: body.type === 302 ? 302 : 301,
    active: body.active !== false,
    note: body.note,
  });
  return NextResponse.json({ data: doc });
}
