import { redirect } from "next/navigation";

// New customer registration is closed for now. Send visitors to the sign-in page.
export default function RegisterPage() {
  redirect("/login");
}
