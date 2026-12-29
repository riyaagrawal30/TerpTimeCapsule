// Reads a photo, video or voice note in the browser before upload. Owner: Theeksha.
// In a browser, pickers and recorders give a blob: or data: link, which fetch can read.

/** The file's bytes and its type as the browser reports it (for example "audio/mp4"). */
export async function readMedia(uri: string): Promise<{ bytes: Uint8Array; mimeType: string | null }> {
  const blob = await (await fetch(uri)).blob();
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type || null };
}
