import { NextResponse } from "next/server";
import connectDatabase from "@/libs/database";
import Redirect from "@/model/Redirect";

export const dynamic = "force-dynamic";

// Public list of active redirects, consumed (and cached) by middleware.
export async function GET() {
  try {
    await connectDatabase();
    const list = await Redirect.find({ active: true }).select("from to type -_id").lean();
    return NextResponse.json(list);
  } catch (error) {
    return NextResponse.json([]);
  }
}
