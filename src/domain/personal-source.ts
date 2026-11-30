export interface SourceAttachment {
  url: string;
  label: string | null;
}
const credentialParameter = /^(?:token|access_token|api_key|apikey|secret|password|authorization)$/i;

/** A citation is public HTTPS text; validation never contacts its destination. */
export function shareableSourceUrl(value: string): string | null {
  try {
    if (/[\u0000-\u0020\u007f]/u.test(value)) return null;
    const url = new URL(value);
    const hostname = url.hostname.replace(/\.$/, "");
    const authority = /^https:\/\/([^/?#]*)/i.exec(value)?.[1] ?? "";
    const fragment = url.hash.slice(1);
    const credentialFragment = [...new Set([fragment, fragment.slice(fragment.indexOf("?") + 1)])].some((part) =>
      [...new URLSearchParams(part)].some(([key, item]) => credentialParameter.test(key) && item.length > 0),
    );
    if (
      url.protocol !== "https:" ||
      !authority ||
      value.includes("\\") ||
      url.username ||
      url.password ||
      url.port ||
      authority.includes(":") ||
      !hostname.includes(".") ||
      hostname.split(".").some((label) => !label) ||
      /^[\d.]+$/.test(hostname) ||
      /(?:^|\.)(?:localhost|local|lan|internal|home)$/i.test(hostname) ||
      credentialFragment ||
      [...url.searchParams.keys()].some((key) =>
        credentialParameter.test(key),
      )
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

function validUnicode(value: string): boolean {
  return !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(
    value,
  );
}

/** Missing attachments migrate to null; malformed attachments reject the whole read. */
export function parseSourceAttachment(value: unknown): SourceAttachment | null {
  if (value === undefined || value === null) return null;
  const invalid = () =>
    new Error(
      "Use a public HTTPS source URL up to 2,048 characters and an optional label up to 120. Your data was kept.",
    );
  if (typeof value !== "object" || Array.isArray(value)) throw invalid();
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) throw invalid();
  const fields = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(fields).some((key) => key !== "url" && key !== "label"))
    throw invalid();
  if (Object.values(fields).some((field) => !("value" in field)))
    throw invalid();
  const url: unknown = fields.url?.value;
  const label: unknown = fields.label?.value;
  if (typeof url !== "string" || url.length > 2048 || !validUnicode(url))
    throw invalid();
  const safe = shareableSourceUrl(url);
  if (!safe || safe.length > 2048) throw invalid();
  if (
    label !== undefined &&
    label !== null &&
    (typeof label !== "string" ||
      !label.trim() ||
      label.length > 120 ||
      !validUnicode(label))
  )
    throw invalid();
  return { url: safe, label: typeof label === "string" ? label.trim() : null };
}
