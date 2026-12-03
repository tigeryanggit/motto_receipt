"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { ReceiptRow } from "@/lib/receipts-db";

type UserChoice = { id: string; displayName: string };

export default function ReceiptEditDialog({
  receipt,
  onClose,
  onSaved,
}: {
  receipt: ReceiptRow;
  onClose: () => void;
  onSaved: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [users, setUsers] = useState<UserChoice[]>([]);
  const [choicesError, setChoicesError] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const controller = new AbortController();
    fetch("/api/users/choices", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to load user choices");
        }
        const payload = (await response.json()) as { users: UserChoice[] };
        setUsers(payload.users);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setChoicesError(true);
        }
      });
    return () => {
      controller.abort();
      dialog?.close();
    };
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }
    const formData = new FormData(event.currentTarget);
    formData.set("referenceNo", receipt.referenceNo);
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/receipts", { method: "PATCH", body: formData });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(payload?.error ?? "儲存修改失敗，請稍後再試。");
        return;
      }
      onSaved();
    } catch {
      setError("儲存修改失敗，請稍後再試。");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="receipt-edit-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) onClose();
      }}
      className="m-auto max-h-[92vh] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-xl backdrop:bg-slate-900/50"
    >
      <h3 id="receipt-edit-title" className="text-lg font-semibold text-slate-900">
        修改收據 {receipt.referenceNo}
      </h3>
      <form onSubmit={save} className="mt-4 space-y-4">
        <fieldset disabled={saving} className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
          <label className="grid gap-1">
            收據日期
            <input name="receiptDate" type="date" defaultValue={receipt.receiptDate} required className={inputClass} />
          </label>
          <label className="grid gap-1">
            金額
            <input name="amount" inputMode="decimal" defaultValue={receipt.amount} required className={inputClass} />
          </label>
          <label className="grid gap-1 sm:col-span-2">
            描述
            <input name="remarks" defaultValue={receipt.remarks} maxLength={200} required className={inputClass} />
          </label>
          <label className="grid gap-1 sm:col-span-2">
            姓名
            <select name="userId" defaultValue="" className={inputClass}>
              <option value="">{receipt.userName}</option>
              {users.filter((user) => user.displayName !== receipt.userName).map((user) => (
                <option key={user.id} value={user.id}>{user.displayName}</option>
              ))}
            </select>
          </label>
        </fieldset>
        {choicesError && <p role="status" className="text-sm text-red-700">無法載入使用者名單。</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">
            取消
          </button>
          <button type="submit" disabled={saving} className="rounded-lg bg-[#001f3f] px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            {saving ? "儲存中..." : "儲存"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
