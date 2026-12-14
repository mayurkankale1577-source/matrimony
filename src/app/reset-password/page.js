import ResetPasswordForm from "./ResetPasswordForm";

export const metadata = {
  title: "Reset password | Matrimony",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({ searchParams }) {
  const params = await searchParams;
  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-gradient-to-br from-pink-500 via-purple-500 to-indigo-600 px-4 py-10">
      <ResetPasswordForm token={typeof params?.token === "string" ? params.token : ""} />
    </main>
  );
}
