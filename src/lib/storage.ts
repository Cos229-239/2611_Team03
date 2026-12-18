import { supabase } from '@/lib/supabase';

const BUCKET = 'photo-bucket';

// uploads a photo from web or mobile into the user's own folder
export async function uploadMoodiPhoto(
  fileUri: string,
  fileName: string,
): Promise<{ url: string | null; path: string | null; error: string | null }> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;

  if (!userId) {
    return { url: null, path: null, error: 'Must be logged in to upload photos.' };
  }

  // keep each user's files in their own folder so security rules pass
  const path = `${userId}/${Date.now()}-${fileName}`;

  try {
    // turn the local image uri into raw bytes supabase can store
    const response = await fetch(fileUri);
    const arrayBuffer = await response.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      return { url: null, path: null, error: uploadError.message };
    }

    const { data: publicData } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return { url: publicData.publicUrl, path, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Photo upload failed.';
    return { url: null, path: null, error: message };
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
