import { supabase } from '@/lib/supabase';

const BUCKET = 'photo-bucket';

export interface MoodiPhotoUploadError {
  bucket: string;
  message: string;
  status: number | null;
  statusCode: string | null;
  code: string | null;
  details: string | null;
  hint: string | null;
}

export interface MoodiPhotoUploadResult {
  url: string | null;
  path: string | null;
  error: string | null;
  errorDetails: MoodiPhotoUploadError | null;
}

function sanitizeErrorText(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0) return null;
  return value
    .replace(/\b(?:Bearer\s+)?eyJ[a-zA-Z0-9._-]+\b/g, '[redacted]')
    .replace(/\bhttps?:\/\/[^\s"'<>]+/gi, '[redacted-url]')
    .replace(
      /(authorization|api[_-]?key|token|password|secret)(\s*[:=]\s*)[^\s,;]+/gi,
      '$1$2[redacted]'
    );
}

export function describeMoodiPhotoError(
  error: unknown,
): MoodiPhotoUploadError {
  const properties =
    error && typeof error === 'object'
      ? (error as Record<string, unknown>)
      : {};
  const message =
    error instanceof Error
      ? error.message
      : typeof properties.message === 'string'
        ? properties.message
        : 'Photo upload failed.';

  return {
    bucket: BUCKET,
    message: sanitizeErrorText(message) ?? 'Photo upload failed.',
    status: typeof properties.status === 'number' ? properties.status : null,
    statusCode: sanitizeErrorText(properties.statusCode),
    code: sanitizeErrorText(properties.code),
    details:
      sanitizeErrorText(properties.details) ??
      sanitizeErrorText(properties.error),
    hint: sanitizeErrorText(properties.hint),
  };
}

function failedUpload(error: unknown): MoodiPhotoUploadResult {
  const errorDetails = describeMoodiPhotoError(error);
  return {
    url: null,
    path: null,
    error: errorDetails.message,
    errorDetails,
  };
}

// uploads a photo from web or mobile into the user's own folder
export async function uploadMoodiPhoto(
  fileUri: string,
  fileName: string,
  expectedUserId?: string,
): Promise<MoodiPhotoUploadResult> {
  try {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError) return failedUpload(authError);
    const userId = userData.user?.id;
    if (!userId) {
      return failedUpload(new Error('Must be logged in to upload photos.'));
    }
    if (expectedUserId && userId !== expectedUserId) {
      return failedUpload(
        new Error('Your account changed before the photo upload started.'),
      );
    }

    // Keep each user's files in their own folder so storage policies can scope access.
    const path = `${userId}/${Date.now()}-${fileName}`;
    // turn the local image uri into raw bytes supabase can store
    const response = await fetch(fileUri);
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0) {
      return failedUpload(new Error('The captured image contains no data.'));
    }

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      return failedUpload(uploadError);
    }

    const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return {
      url: publicData.publicUrl,
      path,
      error: null,
      errorDetails: null,
    };
  } catch (err) {
    return failedUpload(err);
  }
}

// deletes one of the logged-in user's photos by its bucket path
export async function deleteMoodiPhoto(
  path: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  return { error: error?.message ?? null };
}

// Resolves a bucket path or existing URL for cross-profile viewing (e.g., adult reviewing child proof)
export async function getMoodiPhotoUrl(
  pathOrUrl: string,
  expiresInSeconds = 3600,
): Promise<{ url: string | null; error: string | null }> {
  // Pass through local file URIs or already-resolved HTTP(S) URLs
  if (/^(https?:\/\/|file:\/\/|content:\/\/|data:)/i.test(pathOrUrl)) {
    return { url: pathOrUrl, error: null };
  }

  // Request a time-limited signed URL so private buckets still render across accounts
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(pathOrUrl, expiresInSeconds);

  if (error) {
    return { url: null, error: error.message };
  }

  return { url: data?.signedUrl ?? null, error: null };
}
