export const PROFILE_DOCUMENT_MAX_MB = 10;
export const PROFILE_DOCUMENT_HINT = "PDF, PNG, JPEG or WEBP. Max 10 MB.";
export const APPLY_CV_HINT = "PDF or DOCX. Max 10 MB.";

export function validateMaxFileSize(file, maxMb = PROFILE_DOCUMENT_MAX_MB) {
  if (!file) return "Choose a file to upload.";
  if (file.size > maxMb * 1024 * 1024) {
    return `File is too large. Max size is ${maxMb} MB.`;
  }
  return null;
}
