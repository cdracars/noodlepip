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
  return render(english[key], key, params, fallback);
}

export type TranslatorOptions = {
  /** The caller must explicitly opt in for its development build. */
  development?: boolean;
  warn?: (message: string) => void;
};

/** Creates an isolated translator; retain its instance across renders. */
export function createTranslator(
  catalog: unknown,
  options: TranslatorOptions = {},
) {
  const warned = new Set<MessageKey | "unknown">();
  function warn(key: MessageKey | "unknown") {
    if (!options.development || warned.has(key)) return;
    warned.add(key);
    try {
      (options.warn ?? console.warn)(
        key === "unknown"
          ? "Translation unavailable for an unknown message key."
          : `Translation unavailable for ${key}; using English fallback.`,
      );
    } catch {
      // Diagnostics must never prevent readable UI text.
    }
  }
  function translateRuntime(key: unknown, params?: unknown): string {
    if (!isMessageKey(key)) {
      warn("unknown");
      return "Text unavailable.";
    }
    const template = ownValue(catalog, key);
    const compatible = compatibleTemplate(template, english[key]);
    if (!compatible) warn(key);
    return render(
      compatible ? template : undefined,
      key,
      params,
      render(english[key], key, params, "Text unavailable."),
    );
  }
  const translate: typeof t = (key, ...args) => translateRuntime(key, args[0]);
  return { t: translate, translateRuntime };
}

function ownValue(object: unknown, key: string): unknown {
  try {
    if (!object || typeof object !== "object" || Array.isArray(object)) return;
    const descriptor = Object.getOwnPropertyDescriptor(object, key);
    return descriptor && Object.hasOwn(descriptor, "value")
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function compatibleTemplate(
  template: unknown,
  source: string,
): template is string {
  if (typeof template !== "string" || !template.trim()) return false;
  const placeholder = /\{([A-Za-z][A-Za-z0-9]*)\}/g;
  if (/[{}]/.test(template.replace(placeholder, ""))) return false;
  const names = new Set(
    Array.from(template.matchAll(placeholder), (match) => match[1]),
  );
  const required = new Set(
    Array.from(source.matchAll(placeholder), (match) => match[1]),
  );
  return (
    names.size === required.size &&
    Array.from(required).every((name) => names.has(name))
  );
}

function render(
  template: unknown,
  key: MessageKey,
  params: unknown,
  fallback: string,
): string {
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
        const value = ownValue(params, name);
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
