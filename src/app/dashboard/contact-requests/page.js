import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import ContactRequestsPanel from "@/app/components/ContactRequestsPanel";

export default async function ContactRequestsPage() {
  const token = (await cookies()).get("token")?.value;
  if (!token) redirect("/login");
  let user;
  try {
    user = verifyToken(token);
  } catch {
    redirect("/login");
  }
  if (user?.isDemo) {
    return <main className="min-h-[70vh] bg-slate-50 px-4 py-10"><section className="mx-auto max-w-3xl rounded-2xl border bg-white p-8 text-center"><h1 className="text-2xl font-bold">डेमोमध्ये संपर्क विनंत्या बंद आहेत</h1><p className="mt-2 text-slate-600">सामान्य सदस्य खात्यात हा पर्याय वापरता येईल.</p></section></main>;
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">गोपनीयता</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">संपर्क विनंत्या</h1>
          <p className="mt-2 text-sm text-slate-600">खाजगी प्रोफाइलशी संपर्क कोण करू शकतो हे तुम्ही ठरवा.</p>
        </header>
        <ContactRequestsPanel currentUserId={user.id} />
      </div>
    </main>
  );
}
