import { NextRequest, NextResponse } from "next/server";
import { saveCompanyInfo } from "@/lib/company";
import { getSessionUser } from "@/lib/session";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function logoType(bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return "image/jpeg";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function PUT(request: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: user ? 403 : 401 });
  }
  if (Number(request.headers.get("content-length")) > MAX_LOGO_BYTES + 16384) {
    return NextResponse.json({ error: "The logo must be 2 MB or smaller." }, { status: 413 });
  }
  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const nameEn = value("nameEn");
  const nameZh = value("nameZh");
  const addressEn = value("addressEn");
  const addressZh = value("addressZh");
  const navbarColor = value("navbarColor") || null;
  if (nameEn.length > 200 || nameZh.length > 200 || addressEn.length > 2000 || addressZh.length > 2000) {
    return NextResponse.json({ error: "A name or address exceeds its length limit." }, { status: 400 });
  }
  if (navbarColor && !/^#[0-9a-f]{6}$/i.test(navbarColor)) {
    return NextResponse.json({ error: "Choose a valid navbar color." }, { status: 400 });
  }

  const file = form.get("logo");
  let logo = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_LOGO_BYTES) {
      return NextResponse.json({ error: "The logo must be 2 MB or smaller." }, { status: 413 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = logoType(bytes);
    if (!mime) {
      return NextResponse.json({ error: "Upload a PNG, JPEG, or WebP image." }, { status: 400 });
    }
    logo = { bytes, mime };
  }
  try {
    await saveCompanyInfo(
      { nameEn, nameZh, addressEn, addressZh, navbarColor },
      logo,
      !logo && form.has("removeLogo")
    );
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Company information save failed", error);
    return NextResponse.json({ error: "Company information is temporarily unavailable." }, { status: 503 });
  }
}
