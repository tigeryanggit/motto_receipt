import { NextRequest } from "next/server";
import { companyStorageConfigured, getCompanyLogo } from "@/lib/company";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const download = request.nextUrl.searchParams.has("download");
  if (download) {
    const user = await getSessionUser();
    if (!user || user.role !== "admin") {
      return new Response(null, { status: user ? 403 : 401 });
    }
  }
  if (!companyStorageConfigured()) return new Response(null, { status: 404 });
  try {
    const logo = await getCompanyLogo();
    if (!logo) return new Response(null, { status: 404 });
    const extension = logo.mime.split("/")[1];
    return new Response(new Uint8Array(logo.bytes), {
      headers: {
        "Content-Type": logo.mime,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="company-logo.${extension}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Company logo load failed", error);
    return new Response(null, { status: 503 });
  }
}
