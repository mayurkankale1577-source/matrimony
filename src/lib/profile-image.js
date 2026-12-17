const CLOUDINARY_HOST = "res.cloudinary.com";

// This is an incoming Cloudinary transformation: it replaces the uploaded
// original before storage instead of keeping a large original plus a copy.
export function getProfileUploadOptions() {
  return {
    folder: "matrimony",
    resource_type: "image",
    format: "webp",
    transformation: [{ width: 1200, height: 1600, crop: "limit", quality: "auto:good" }],
  };
}

export function getCloudinaryProfilePublicId(imageUrl) {
  try {
    const url = new URL(imageUrl);
    if (url.hostname !== CLOUDINARY_HOST) return null;
    const marker = "/image/upload/";
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex < 0) return null;
    const parts = url.pathname.slice(markerIndex + marker.length).split("/").filter(Boolean);
    const versionIndex = parts.findIndex((part) => /^v\d+$/.test(part));
    if (versionIndex >= 0) parts.splice(0, versionIndex + 1);
    const last = parts.length - 1;
    if (last < 0) return null;
    parts[last] = parts[last].replace(/\.[a-z0-9]+$/i, "");
    const publicId = parts.join("/");
    return publicId.startsWith("matrimony/") ? publicId : null;
  } catch {
    return null;
  }
}

function getCloudinaryImageUrl(imageUrl, transformations) {
  if (!imageUrl) return "";

  try {
    const url = new URL(imageUrl);
    if (url.hostname !== CLOUDINARY_HOST || !url.pathname.includes("/image/upload/")) {
      return "";
    }

    url.pathname = url.pathname.replace(
      "/image/upload/",
      `/image/upload/${transformations}/`
    );

    return url.toString();
  } catch {
    return "";
  }
}

// Card images are small, CDN-cached Cloudinary variants. Public/free users get
// the same-size blurred variant; Premium members get a clear preview.
export function getProfileThumbnailUrl(imageUrl, { blurred = false } = {}) {
  const transformations = blurred
    ? "c_fill,g_auto,w_480,h_360,e_blur:800,q_auto:eco,f_auto"
    : "c_fill,g_auto,w_480,h_360,q_auto:eco,f_auto";
  return getCloudinaryImageUrl(imageUrl, transformations);
}

export function getBlurredProfileImageUrl(imageUrl) {
  return getCloudinaryImageUrl(imageUrl, "c_fill,g_auto,w_480,h_640,e_blur:800,q_auto:eco,f_auto");
}

export function getPremiumProfileImageUrl(imageUrl, { width = 900, height = 1200 } = {}) {
  const safeWidth = Math.max(1, Math.min(1600, Math.round(width)));
  const safeHeight = Math.max(1, Math.min(2000, Math.round(height)));
  return getCloudinaryImageUrl(imageUrl, `c_limit,w_${safeWidth},h_${safeHeight},q_auto:good,f_auto`);
}
