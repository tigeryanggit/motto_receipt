"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { HexColorPicker } from "react-colorful";
import type { CompanyInfo } from "@/lib/company";

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-base";
const logoTypes = ["image/png", "image/jpeg", "image/webp"];

export default function CompanyInfoForm({ company, defaultColor }: { company: CompanyInfo; defaultColor: string }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [color, setColor] = useState(company.navbarColor ?? defaultColor);
  const [hexInput, setHexInput] = useState(company.navbarColor ?? defaultColor);
  const [customColor, setCustomColor] = useState(Boolean(company.navbarColor));
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoError, setLogoError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const activeColor = customColor ? color : defaultColor;
  const logoUrl = logoPreview ?? (
    company.logoVersion && !removeLogo ? `/api/company/logo?v=${company.logoVersion}` : null
  );

  useEffect(() => {
    if (logoPreview) return () => URL.revokeObjectURL(logoPreview);
  }, [logoPreview]);

  function selectLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setLogoError("");
    if (!file) {
      setLogoPreview(null);
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024 || (file.type && !logoTypes.includes(file.type))) {
      event.currentTarget.value = "";
      setLogoPreview(null);
      setLogoError("Choose a PNG, JPEG or WebP image up to 2 MB.");
      return;
    }
    setRemoveLogo(false);
    setLogoPreview(URL.createObjectURL(file));
  }

  function clearLogoSelection() {
    if (fileInput.current) fileInput.current.value = "";
    setLogoPreview(null);
    setLogoError("");
  }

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
      clearLogoSelection();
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
    setHexInput(nextColor);
    setCustomColor(true);
    setCopyStatus("");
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
          <div className="flex flex-wrap items-end gap-4">
            <label className="grid min-w-0 flex-1 basis-52 gap-1">
              Company logo
              <input ref={fileInput} name="logo" type="file" accept={logoTypes.join(",")} onChange={selectLogo} aria-describedby="company-logo-hint" className={fieldClass} />
              <span id="company-logo-hint" className="font-normal text-slate-600">PNG, JPEG or WebP, up to 2 MB.</span>
            </label>
            {logoUrl && (
              <img
                src={logoUrl}
                alt={logoPreview ? "Selected company logo preview" : "Current company logo"}
                className="size-20 shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-1 object-contain"
                onError={logoPreview ? () => {
                  clearLogoSelection();
                  setLogoError("This image could not be previewed. Choose another file.");
                } : undefined}
              />
            )}
          </div>
          {logoError && <p role="alert" className="text-red-700">{logoError}</p>}
          {(logoPreview || company.logoVersion) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {logoPreview && (
                <>
                  <span role="status" className="font-normal text-slate-600">Preview · Save to apply</span>
                  <button type="button" onClick={clearLogoSelection} className="underline">Clear selection</button>
                </>
              )}
              {company.logoVersion && <a href="/api/company/logo?download" className="text-slate-900 underline">Download saved logo</a>}
              {company.logoVersion && !logoPreview && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="removeLogo" checked={removeLogo} onChange={(event) => setRemoveLogo(event.target.checked)} />
                  Remove current logo
                </label>
              )}
            </div>
          )}
        </div>
        <div role="group" aria-labelledby="navbar-color-label" className="space-y-3 border-t border-slate-200 pt-4 sm:col-span-2">
          <div className="flex max-w-sm items-center justify-between gap-3">
            <span id="navbar-color-label">Navbar color</span>
            <button type="button" onClick={() => {
              setCustomColor(false);
              setHexInput(defaultColor);
              setCopyStatus("");
            }} className="underline">Use default</button>
          </div>
          <div className="max-w-sm space-y-3">
            <HexColorPicker
              color={activeColor}
              onChange={chooseColor}
              inert={saving}
              className="!h-44 !w-full [&_.react-colorful__saturation]:!rounded-xl [&_.react-colorful__hue]:!mt-3 [&_.react-colorful__hue]:!h-4 [&_.react-colorful__hue]:!rounded-full [&_.react-colorful__pointer]:!size-5"
            />
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span aria-hidden="true" className="size-7 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: activeColor }} />
              <label className="flex min-w-0 flex-1 items-center gap-2">
                <span>Hex</span>
                <input
                  value={hexInput}
                  required
                  pattern="#?[0-9A-Fa-f]{6}"
                  title="Enter six hexadecimal digits, for example #123456"
                  maxLength={7}
                  spellCheck={false}
                  onChange={(event) => {
                    const next = event.target.value;
                    setHexInput(next);
                    if (/^#?[0-9a-f]{6}$/i.test(next)) chooseColor(`#${next.replace(/^#/, "")}`);
                  }}
                  className="w-full min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono uppercase"
                />
              </label>
              <button type="button" className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(activeColor);
                  setCopyStatus("Copied");
                } catch {
                  setCopyStatus("Unable to copy");
                }
              }}>Copy</button>
              <span role="status" className="sr-only">{copyStatus}</span>
            </div>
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
