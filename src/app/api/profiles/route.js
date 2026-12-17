import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";
import {
  getProfilesPage,
  getDistricts,
  attachAccessibleProfilePhones,
} from "@/services/profile.service";
import { getProfileThumbnailUrl } from "@/lib/profile-image";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // District Dropdown
    if (searchParams.get("dropdown") === "districts") {
      const districts = await getDistricts();

      return NextResponse.json({
        success: true,
        data: districts,
      }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
    }

    // Profile Listing
    const filters = {
      gender: searchParams.get("gender") || "",
      district: searchParams.get("district") || "",
    };

    const requestedPage = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    let user = null;
    let isPremium = false;
    if (token) {
      try {
        user = verifyToken(token);
        if (user?.id && !user.isDemo) {
          const [rows] = await db.query("SELECT is_premium, (premium_expiry IS NULL OR premium_expiry >= NOW()) AS premium_active FROM users WHERE id = ?", [user.id]);
          isPremium = hasActivePremium(rows[0]);
        }
      } catch (error) {
        console.error("Profile listing membership lookup failed:", error.code || error.message);
      }
    }
    if (requestedPage > 1) {
      if (!user) {
        return NextResponse.json({ success: false, message: "अधिक प्रोफाइल पाहण्यासाठी लॉगिन करा." }, { status: 401 });
      }
      if (user.isDemo || !isPremium) {
        return NextResponse.json({ success: false, message: "अधिक प्रोफाइल पाहण्यासाठी Premium सदस्यत्व आवश्यक आहे." }, { status: 403 });
      }
    }

    const result = await getProfilesPage(filters, {
      page: requestedPage,
      pageSize: 9,
      excludeUserId: user && !user.isDemo ? Number(user.id) : null,
    });
    if (!result.databaseAvailable) {
      return NextResponse.json(
        { success: false, message: "Database is temporarily unavailable." },
        { status: 503 }
      );
    }
    let profiles = result.profiles;
    const hasMore = result.hasMore;
    if (user && !user.isDemo && isPremium) {
      profiles = await attachAccessibleProfilePhones(profiles, Number(user.id), isPremium);
    }
    const publicProfiles = profiles.map((profile) => ({
      ...profile,
      image_url: profile.visibility === "private"
        ? ""
        : isPremium
          ? getProfileThumbnailUrl(profile.image_url)
          : getProfileThumbnailUrl(profile.image_url, { blurred: true }),
    }));

    const cacheControl = !user && requestedPage === 1
      ? "public, max-age=60, stale-while-revalidate=300"
      : "private, no-store, max-age=0";

    return NextResponse.json({
      success: true,
      data: publicProfiles,
      hasMore,
    }, { headers: { "Cache-Control": cacheControl } });

  } catch (error) {
    console.error("Profiles API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Server Error",
      },
      {
        status: 500,
      }
    );
  }
}
