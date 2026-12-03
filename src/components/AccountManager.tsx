"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser } from "@/lib/users";

const fieldClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base";
const primaryButton = "rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50";

export default function AccountManager({ initialUsers }: { initialUsers: PublicUser[] }) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [form, setForm] = useState<"create" | PublicUser | null>(null);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">Account Management</h1>
        <button type="button" onClick={() => setForm("create")} className={primaryButton}>
          Create User
        </button>
      </header>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table aria-label="Existing users" className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
            <tr>
              {["Display name", "Login name", "Role", "Status", "Actions"].map((column) => (
                <th key={column} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50">
                <th scope="row" className="px-4 py-3 font-medium text-slate-900">{user.displayName}</th>
                <td className="px-4 py-3">{user.username}</td>
                <td className="whitespace-nowrap px-4 py-3">{user.role === "admin" ? "Admin" : "General user"}</td>
                <td className="px-4 py-3">{user.active ? "Active" : "Inactive"}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    aria-label={`Edit ${user.username}`}
                    onClick={() => setForm(user)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-900 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-5 text-slate-500">No users yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {form && (
        <UserForm
          user={form === "create" ? null : form}
          onClose={() => setForm(null)}
          onSaved={(updatedUsers) => {
            setUsers(updatedUsers);
            setForm(null);
            router.refresh();
          }}
        />
      )}
    </main>
  );
}

function UserForm({
  user,
  onClose,
  onSaved,
}: {
  user: PublicUser | null;
  onClose: () => void;
  onSaved: (users: PublicUser[]) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }
    const fields = new FormData(event.currentTarget);
    const values = {
      displayName: fields.get("displayName"),
      role: fields.get("role"),
      password: fields.get("password"),
    };
    const body = user
      ? { ...values, active: fields.has("active") }
      : { ...values, username: fields.get("username") };
    const failureMessage = user ? "Unable to update user." : "Unable to create user.";
    setPending(true);
    setError("");
    try {
      const response = await fetch(user ? `/api/users/${user.id}` : "/api/users", {
        method: user ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => null)) as { users?: PublicUser[]; error?: string } | null;
      if (!response.ok || !payload?.users) {
        setError(payload?.error ?? failureMessage);
        return;
      }
      onSaved(payload.users);
    } catch {
      setError(failureMessage);
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="user-form-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="m-auto max-h-[92vh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/50"
    >
      <h2 id="user-form-title" className="text-xl font-semibold text-slate-900">
        {user ? "Edit User" : "User Creation"}
      </h2>
      <form onSubmit={save} className="mt-5 space-y-4">
        <fieldset disabled={pending} className="grid gap-4 text-sm font-medium text-slate-700 sm:grid-cols-2">
          <label>
            Display name
            <input name="displayName" defaultValue={user?.displayName ?? ""} required maxLength={80} className={fieldClass} />
          </label>
          <label>
            Login name
            <input name="username" defaultValue={user?.username ?? ""} readOnly={Boolean(user)} required autoComplete="off" className={`${fieldClass} read-only:bg-slate-50`} />
          </label>
          <label>
            {user ? "New password (optional)" : "Password"}
            <input name="password" type="password" required={!user} minLength={6} autoComplete="new-password" className={fieldClass} />
          </label>
          <label>
            Role
            <select name="role" defaultValue={user?.role ?? "user"} className={fieldClass}>
              <option value="user">General user</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          {user && (
            <label className="flex items-center gap-2 sm:col-span-2">
              <input name="active" type="checkbox" defaultChecked={user.active} />
              Active
            </label>
          )}
        </fieldset>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={pending} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={pending} className={primaryButton}>
            {user ? (pending ? "Saving..." : "Save") : (pending ? "Creating..." : "Create User")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
