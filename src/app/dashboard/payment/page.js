import { redirect } from "next/navigation";

export default function LegacyDashboardPaymentPage() {
  redirect("/dashboard/premium");
}
