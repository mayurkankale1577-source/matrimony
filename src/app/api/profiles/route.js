import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import db from "@/lib/db";
import { hasActivePremium } from "@/services/user.service";
import {
  getProfiles,
  getProfilesPage,
  getDistricts,
} from "@/services/profile.service";
import { getBlurredProfileImageUrl } from "@/lib/profile-image";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // District Dropdown
    if (searchParams.get("dropdown") === "districts") {
      const districts = await getDistricts();

      return NextResponse.json({
        success: true,
        data: districts,
      });
    }

    // Profile Listing
    const filters = {
      gender: searchParams.get("gender") || "",
      district: searchParams.get("district") || "",
    };

    const pageParam = searchParams.get("page");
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
    let profiles;
    let hasMore;
    if (pageParam !== null) {
      let excludeUserId = null;
      if (user && !user.isDemo) excludeUserId = Number(user.id);
      const result = await getProfilesPage(filters, {
        page: pageParam,
        pageSize: 9,
        excludeUserId,
      });
      if (!result.databaseAvailable) {
        return NextResponse.json(
          { success: false, message: "Database is temporarily unavailable." },
          { status: 503 }
        );
      }
      profiles = result.profiles;
      hasMore = result.hasMore;
    } else {
      profiles = await getProfiles(filters);
    }
    const publicProfiles = profiles.map((profile) => ({
      ...profile,
      image_url: profile.visibility === "private"
        ? ""
        : isPremium
          ? (profile.image_url || "")
          : getBlurredProfileImageUrl(profile.image_url),
    }));

    return NextResponse.json({
      success: true,
      data: publicProfiles,
      ...(pageParam !== null ? { hasMore } : {}),
    }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });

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
