export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export function resolveCloudinaryConfig(siteOverride?: Partial<CloudinaryConfig>): CloudinaryConfig | null {
  const envCloud = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || '';
  const envPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim() || '';
  const cloudName = siteOverride?.cloudName?.trim() || envCloud;
  const uploadPreset = siteOverride?.uploadPreset?.trim() || envPreset;
  if (!cloudName || !uploadPreset) return null;
  return { cloudName, uploadPreset };
}

export async function uploadToCloudinary(
  file: File,
  resourceType: 'image' | 'video',
  config: CloudinaryConfig
): Promise<string> {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    config.cloudName
  )}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', config.uploadPreset);

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.secure_url) {
    const message =
      payload?.error?.message ||
      `Cloudinary upload failed (HTTP ${response.status}). Verify your cloud name and unsigned upload preset.`;
    throw new Error(message);
  }

  return String(payload.secure_url);
}
