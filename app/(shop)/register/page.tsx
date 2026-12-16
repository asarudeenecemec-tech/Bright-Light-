import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AuthShell from "@/components/shop/AuthShell";
import RegisterForm from "@/components/shop/RegisterForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNext } from "@/lib/nav";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a Bright Light Electronics account to send price and stock enquiries, and follow our replies.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.next) ? sp.next[0] : sp.next;
  const next = safeNext(raw);
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : next || "/account");

  return (
    <AuthShell
      eyebrow="Join us"
      title="Create your account."
      subtitle="Browsing is always open. Create an account when you are ready to ask about a product, book a repair or follow your enquiries."
      footer={
        <>
          Already have an account?{" "}
          <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-ember-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm next={next} />
    </AuthShell>
  );
}
