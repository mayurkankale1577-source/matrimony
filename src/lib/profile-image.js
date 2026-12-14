const CLOUDINARY_HOST = "res.cloudinary.com";

/**
 * Return a Cloudinary-transformed preview so the original profile image URL
 * is never sent to the public home page. Downloads from the preview URL stay
 * blurred as well.
 */
export function getBlurredProfileImageUrl(imageUrl) {
  if (!imageUrl) return "";

  try {
    const url = new URL(imageUrl);
    if (url.hostname !== CLOUDINARY_HOST || !url.pathname.includes("/image/upload/")) {
      return "";
    }

    url.pathname = url.pathname.replace(
      "/image/upload/",
      "/image/upload/e_blur:1000/"
    );

    return url.toString();
  } catch {
    return "";
  }
}
