"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function LogoutButton({
  className = "btn-outline",
  label = "Sign out",
}: {
  className?: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button onClick={logout} disabled={busy} className={className}>
      <LogOut className="h-4 w-4" />
      {busy ? "Signing out…" : label}
    </button>
  );
}
