"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { CompanyInfo } from "@/lib/company";

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-base";
const swatches = [
  { name: "Navy", color: "#001f3f" },
  { name: "Red", color: "#b91c1c" },
  { name: "Forest green", color: "#166534" },
  { name: "Purple", color: "#6b21a8" },
  { name: "White", color: "#ffffff" },
];

export default function CompanyInfoForm({ company, defaultColor }: { company: CompanyInfo; defaultColor: string }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [color, setColor] = useState(company.navbarColor ?? defaultColor);
  const [customColor, setCustomColor] = useState(Boolean(company.navbarColor));
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    form.set("navbarColor", customColor ? color : "");
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/company", { method: "PUT", body: form });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(payload?.error ?? "Unable to save company information.");
        return;
      }
      if (fileInput.current) fileInput.current.value = "";
      setRemoveLogo(false);
      setMessage("Company information saved.");
      router.refresh();
    } catch {
      setError("Unable to save company information.");
    } finally {
      setSaving(false);
    }
  }

  function chooseColor(nextColor: string) {
    setColor(nextColor);
    setCustomColor(true);
  }

  return (
    <form onSubmit={save} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <fieldset disabled={saving} className="grid gap-5 text-sm font-medium text-slate-700 sm:grid-cols-2">
        <label className="grid gap-1">
          Company name (English)
          <input name="nameEn" lang="en" maxLength={200} defaultValue={company.nameEn} className={fieldClass} />
        </label>
        <label className="grid gap-1">
          Company name (Chinese)
          <input name="nameZh" lang="zh-Hant" maxLength={200} defaultValue={company.nameZh} className={fieldClass} />
        </label>
        <label className="grid gap-1">
          Address (English)
          <textarea name="addressEn" lang="en" rows={3} maxLength={2000} defaultValue={company.addressEn} className={fieldClass} />
        </label>
        <label className="grid gap-1">
          Address (Chinese)
          <textarea name="addressZh" lang="zh-Hant" rows={3} maxLength={2000} defaultValue={company.addressZh} className={fieldClass} />
        </label>
        <div className="space-y-3 border-t border-slate-200 pt-4 sm:col-span-2">
          <label className="grid gap-1">
            Company logo
            <input ref={fileInput} name="logo" type="file" accept="image/png,image/jpeg,image/webp" className={fieldClass} />
            <span className="font-normal text-slate-600">PNG, JPEG or WebP, up to 2 MB.</span>
          </label>
          {company.logoVersion && (
            <div className="flex flex-wrap items-center gap-4">
              <img src={`/api/company/logo?v=${company.logoVersion}`} alt="Current company logo" className="size-12 rounded border border-slate-200 object-contain" />
              <a href="/api/company/logo?download" className="text-slate-900 underline">Download logo</a>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="removeLogo" checked={removeLogo} onChange={(event) => setRemoveLogo(event.target.checked)} />
                Remove current logo
              </label>
            </div>
          )}
        </div>
        <div className="space-y-3 border-t border-slate-200 pt-4 sm:col-span-2">
          <label className="flex items-center gap-3">
            Navbar color
            <input type="color" value={customColor ? color : defaultColor} onChange={(event) => chooseColor(event.target.value)} className="h-9 w-12 cursor-pointer" />
            <span className="font-mono">{customColor ? color : defaultColor}</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {swatches.map((swatch) => (
              <button
                key={swatch.color}
                type="button"
                aria-label={swatch.name}
                aria-pressed={customColor && color === swatch.color}
                onClick={() => chooseColor(swatch.color)}
                style={{ backgroundColor: swatch.color }}
                className="size-8 rounded-md border border-slate-300 aria-pressed:ring-2 aria-pressed:ring-slate-900 aria-pressed:ring-offset-2"
              />
            ))}
            <button type="button" onClick={() => setCustomColor(false)} className="ml-2 underline">Use default</button>
          </div>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-800">{message}</p>}
      <button type="submit" disabled={saving} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        {saving ? "Saving..." : "Save company info"}
      </button>
    </form>
  );
}
