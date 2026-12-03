"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/users";

type NavbarUser = {
  role: Role;
  displayName: string;
} | null;

export default function Navbar({
  user,
  isDevelopment,
  navbarColor,
  logoVersion,
}: {
  user: NavbarUser;
  isDevelopment: boolean;
  navbarColor: string | null;
  logoVersion: string | null;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function closeOnOutside(event: MouseEvent) {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const itemClass = "block w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50";
  const childClass = "block w-full py-2 pl-8 pr-4 text-left text-sm text-slate-600 hover:bg-slate-50";
  const headerColor = isDevelopment
    ? "border-red-800 bg-red-700"
    : "border-[#001433] bg-[#001f3f]";
  const rgb = navbarColor?.slice(1).match(/../g)?.map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const light = rgb && rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179;

  return (
    <header
      className={`sticky top-0 z-40 border-b ${headerColor} ${light ? "text-black" : "text-white"}`}
      style={navbarColor ? { backgroundColor: navbarColor, borderColor: navbarColor } : undefined}
    >
      <div ref={panelRef} className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href={user ? "/" : "/login"} className="flex shrink-0 items-center gap-2 text-lg font-semibold tracking-tight">
          {logoVersion && (
            <img src={`/api/company/logo?v=${logoVersion}`} alt="Company logo" className="size-9 shrink-0 rounded bg-white object-contain" />
          )}
          上傳收據
          {isDevelopment && (
            <span className="rounded bg-amber-300 px-2 py-0.5 text-xs font-bold text-slate-950">
              DEV
            </span>
          )}
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
          {user && (
            <p className="truncate text-sm font-medium">Sign in as {user.displayName}</p>
          )}
        <button
          type="button"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-current hover:bg-slate-500/20"
        >
          <span className="flex w-5 flex-col gap-1.5" aria-hidden="true">
            <span className="h-0.5 w-full bg-current" />
            <span className="h-0.5 w-full bg-current" />
            <span className="h-0.5 w-full bg-current" />
          </span>
        </button>
        </div>
        {open && (
          <nav className="absolute right-4 top-14 z-50 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-lg sm:right-6">
            {user?.role === "admin" && (
              <div>
                <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Account Management
                </p>
                <Link href="/accounts" className={childClass} onClick={() => setOpen(false)}>
                  Create User
                </Link>
              </div>
            )}
            {user && (
              <Link href="/account/password" className={itemClass} onClick={() => setOpen(false)}>
                Change password
              </Link>
            )}
            {user?.role === "admin" && (
              <div>
                <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  System Configuration
                </p>
                <Link href="/settings#folder-location" className={childClass} onClick={() => setOpen(false)}>
                  Folder Location
                </Link>
                <Link href="/settings#category-dropdown" className={childClass} onClick={() => setOpen(false)}>
                  Category Dropdown
                </Link>
                <Link href="/settings/company" className={childClass} onClick={() => setOpen(false)}>
                  Company Info
                </Link>
              </div>
            )}
            {user && (
              <Link href="/export" className={itemClass} onClick={() => setOpen(false)}>
                Export Receipts
              </Link>
            )}
            {user ? (
              <form action="/api/auth/logout" method="post">
                <button type="submit" className={itemClass}>
                  Sign Out
                </button>
              </form>
            ) : (
              <Link href="/login" className={itemClass} onClick={() => setOpen(false)}>
                Sign In
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
}
