/** Encoded-file admission only: capture/decoder/browser memory is not bounded. */
export const imageExportLimitBytes = 8 * 1024 * 1024;
let owner: symbol | null = null;

/** One operation per JS runtime; reject instead of retaining queued previews. */
export function acquireImageExport(): () => void {
  if (owner) throw new Error("An image export is already in progress.");
  const token = Symbol();
  owner = token;
  return () => {
    if (owner === token) owner = null;
  };
}

export function assertImageExportSize(size: number): void {
  if (!Number.isSafeInteger(size) || size <= 0 || size > imageExportLimitBytes)
    throw new Error(
      "The card image exceeds the export budget or is unreadable. Use the text equivalent.",
    );
}

/** Validate canonical base64 and PNG signature without allocating decoded bytes.
 * This checks transport and admission, not complete PNG structural validity. */
export function imageExportBase64Size(value: string): number {
  if (
    value.length > 4 * Math.ceil(imageExportLimitBytes / 3) ||
    value.length % 4 !== 0 ||
    !value.startsWith("iVBORw0KGg") ||
    !"opqr".includes(value[10] ?? " ") ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    throw new Error("The card image is invalid or exceeds the export budget.");
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  const last =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".indexOf(
      value[value.length - padding - 1],
    );
  if ((padding === 2 && last % 16 !== 0) || (padding === 1 && last % 4 !== 0))
    throw new Error("The card image encoding is invalid.");
  const size = (value.length / 4) * 3 - padding;
  assertImageExportSize(size);
  return size;
}
