import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import DeleteAccountForm from "@/app/components/DeleteAccountForm";

export default async function DeleteAccountPage() {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect("/login");
  const user = verifyToken(token);
  if (!user) redirect("/login");

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        {user.isDemo ? (
          <section className="rounded-2xl border border-amber-300 bg-amber-50 p-8 text-center text-amber-950">
            <h1 className="text-2xl font-bold">Demo account</h1>
            <p className="mt-2">The review demo account cannot be deleted.</p>
          </section>
        ) : <DeleteAccountForm />}
      </div>
    </main>
  );
}
