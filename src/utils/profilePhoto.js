export const PROFILE_PHOTO_MAX_MB = 5;
export const PROFILE_PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
export const PROFILE_PHOTO_HINT = "JPEG, PNG or WEBP. Max 5 MB.";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXT = /\.(jpe?g|png|webp)$/i;

export function validateProfilePhoto(file) {
  if (!file) return "Choose a photo to upload.";
  const typeOk = ALLOWED_TYPES.has((file.type || "").toLowerCase());
  const extOk = ALLOWED_EXT.test(file.name || "");
  if (!typeOk && !extOk) {
    return "Use a JPEG, PNG or WEBP image.";
  }
  const maxBytes = PROFILE_PHOTO_MAX_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Image too large. Max size is ${PROFILE_PHOTO_MAX_MB} MB.`;
  }
  return null;
}

export function clampPhotoOffset(offset, drawSize, viewport) {
  const max = Math.max(0, (drawSize - viewport) / 2);
  return Math.min(max, Math.max(-max, offset));
}
