import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-auth";

export default async function AdminLayout({ children }) {
  let user;
  try {
    user = await getCurrentAdmin();
  } catch (error) {
    console.error("Admin authorization check failed:", error.code || error.message);
    redirect("/dashboard");
  }

  if (!user) redirect("/dashboard");

  return children;
}
