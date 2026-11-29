import english from "../locales/en.json" with { type: "json" };

/** Add catalog entries as each bounded screen extraction is delivered. */
export type MessageKey = keyof typeof english;
const parameterKinds = {
  "summary.savedIdeas": { count: "number" },
} as const satisfies Partial<
  Record<MessageKey, Readonly<Record<string, "number" | "string">>>
>;
type ParameterSchema = {
  [K in keyof typeof parameterKinds]: {
    [
      P in keyof (typeof parameterKinds)[K]
    ]: (typeof parameterKinds)[K][P] extends "number" ? number : string;
  };
};
type MessageParameters<K extends MessageKey> = K extends keyof ParameterSchema
  ? ParameterSchema[K]
  : undefined;

/** Typed application entry point: keys and required named parameters are checked. */
export function t<K extends MessageKey>(
  key: K,
  ...args: MessageParameters<K> extends undefined
    ? []
    : [params: MessageParameters<K>]
): string {
  return translateRuntime(key, args[0]);
}
function isMessageKey(key: unknown): key is MessageKey {
  return typeof key === "string" && Object.hasOwn(english, key);
}

/** Boundary for untyped runtime keys; never display unknown keys or placeholders. */
export function translateRuntime(key: unknown, params?: unknown): string {
  const fallback = english["common.unavailable"] || "Text unavailable.";
  if (!isMessageKey(key)) return fallback;
  const template = english[key];
  if (typeof template !== "string" || !template.trim()) return fallback;
  try {
    let valid = true;
    const schema: unknown = Object.hasOwn(parameterKinds, key)
      ? Reflect.get(parameterKinds, key)
      : undefined;
    const result = template.replace(
      /\{([A-Za-z][A-Za-z0-9]*)\}/g,
      (_match, name: string) => {
        if (
          !params ||
          typeof params !== "object" ||
          Array.isArray(params) ||
          !Object.hasOwn(params, name) ||
          !schema ||
          typeof schema !== "object" ||
          !Object.hasOwn(schema, name)
        ) {
          valid = false;
          return "";
        }
        const kind: unknown = Reflect.get(schema, name);
        const value: unknown = Reflect.get(params, name);
        if (
          (kind === "number" &&
            typeof value === "number" &&
            Number.isFinite(value)) ||
          (kind === "string" && typeof value === "string")
        )
          return String(value);
        valid = false;
        return "";
      },
    );
    return valid && result.trim() ? result : fallback;
  } catch {
    return fallback;
  }
}
