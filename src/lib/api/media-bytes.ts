// Reads a photo, video or voice note from the phone before upload. Owner: Theeksha.
// The web version is media-bytes.web.ts.
import { File } from 'expo-file-system';

/** The file's bytes. The type is unknown on phones, so it comes from the file name. */
export async function readMedia(uri: string): Promise<{ bytes: Uint8Array; mimeType: string | null }> {
  return { bytes: await new File(uri).bytes(), mimeType: null };
}
