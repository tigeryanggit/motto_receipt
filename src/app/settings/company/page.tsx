import { redirect } from "next/navigation";
import CompanyInfoForm from "@/components/CompanyInfoForm";
import { getCompanyInfo } from "@/lib/company";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CompanyInfoPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect("/");

  const company = await getCompanyInfo().catch((error) => {
    console.error("Company information load failed", error);
    return null;
  });
  const defaultColor = process.env.RECEIPTS_ENV === "development" ? "#b91c1c" : "#001f3f";

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-12">
      <h1 className="text-3xl font-bold text-slate-900">Company Info</h1>
      {company ? <CompanyInfoForm company={company} defaultColor={defaultColor} /> : (
        <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-800">Company information is temporarily unavailable.</p>
      )}
    </main>
  );
}
