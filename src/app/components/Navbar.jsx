import Link from "next/link";
import { cookies } from "next/headers";
import MobileMenu from "./MobileMenu";
import NotificationBell from "./NotificationBell";
import { verifyToken } from "@/lib/auth";

export default async function Navbar() {
  const cookieStore = await cookies();

  const token =
    cookieStore.get("token")?.value;

  const user = token ? verifyToken(token) : null;
  const loggedIn = !!user;

  return (
    <nav className="bg-white shadow sticky top-0 z-50 print:hidden">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">

        <Link
          href="/"
          className="text-2xl font-bold text-pink-600"
        >
        राधाकृष्ण वधूवर सूचक मंडळ
        </Link>

        <div className="flex items-center gap-3">
          {loggedIn && <NotificationBell isDemo={Boolean(user?.isDemo)} />}

          {/* Mobile Menu */}
          <div className="md:hidden">
            <MobileMenu loggedIn={loggedIn} />
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-3">

          <Link
            href="/"
            className="px-4 py-2 border rounded"
          >
            मुख्यपृष्ठ
          </Link>

          {loggedIn ? (
            <>
              <Link
                href="/dashboard"
                className="px-4 py-2 border rounded"
              >
                डॅशबोर्ड
              </Link>

              <Link
                href="/dashboard/profile"
                className="px-4 py-2 bg-pink-600 text-white rounded"
              >
                माझे प्रोफाइल
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-4 py-2 border rounded"
              >
               लॉगिन करा
              </Link>

              <Link
                href="/register"
                className="px-4 py-2 bg-pink-600 text-white rounded"
              >
                नोंदणी करा
              </Link>
            </>
          )}

          </div>
        </div>

      </div>
    </nav>
  );
}
