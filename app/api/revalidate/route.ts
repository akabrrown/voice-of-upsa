import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/server-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await requireStaff();
  if (auth.errorResponse) {
    return auth.errorResponse;
  }

  try {
    const body = await request.json().catch(() => ({}));
    const paths: string[] = Array.isArray(body?.paths)
      ? body.paths.filter((p: unknown) => typeof p === "string" && p.startsWith("/"))
      : ["/", "/categories/all"];

    const uniquePaths = Array.from(new Set(["/", ...paths])).slice(0, 20);
    for (const path of uniquePaths) {
      if (path.includes("[")) {
        revalidatePath(path, "page");
      } else {
        revalidatePath(path);
      }
    }

    return NextResponse.json({ success: true, revalidated: uniquePaths });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to revalidate" },
      { status: 500 }
    );
  }
}
