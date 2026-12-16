import { redirect } from "next/navigation";

export default function LegacyPaymentPage() {
  redirect("/dashboard/premium");
}
