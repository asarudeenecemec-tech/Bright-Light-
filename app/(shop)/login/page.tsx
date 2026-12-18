import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/shop/AuthShell";
import LoginForm from "@/components/shop/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Bright Light Electronics account to send enquiries and follow our replies.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = safeNext(raw);
  const user = await getCurrentUser();
  if (user) {
    const target =
      user.role === "admin"
        ? next.startsWith("/admin")
          ? next
          : "/admin"
        : next.startsWith("/admin")
          ? "/account"
          : next || "/account";
    redirect(target);
  }

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to your account."
      subtitle="Use the username and password for your Bright Light Electronics account. Shop staff accounts also sign in here."
      footer={
        <>
          New to Bright Light?{" "}
          <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ember-600 hover:underline">
            Create an account
          </Link>
          <div className="mt-2">
            <Link href="/explore" className="text-xs font-semibold text-navy-500 hover:text-navy-900">
              Just looking? Browse stock without signing in →
            </Link>
          </div>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
