import * as Font from "expo-font";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { captureRef } from "react-native-view-shot";
import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";
import {
  assertCardImageFontCoverage,
  cardImageFontFamily,
  requireCardImageConsent,
  type CardImageDocument,
  type CardImageLayout,
} from "../domain/card-image";

import { acquireImageExport, imageExportBase64Size } from "./image-cache";

export interface CardImagePreview {
  readonly document: CardImageDocument;
  readonly layout: CardImageLayout | null;
  readonly uri: string | null;
  readonly blob: Blob | null;
}

/** Native text uses actual onLayout height before the dedicated view can export. */
export async function prepareCardImage(
  document: CardImageDocument,
): Promise<CardImagePreview> {
  assertCardImageFontCoverage(document);
  await Font.loadAsync({
    [cardImageFontFamily]: require("../../assets/fonts/AtkinsonHyperlegible-Regular.ttf"),
  });
  return Object.freeze({ document, layout: null, uri: null, blob: null });
}

/** Captures the dedicated 1080x1350 allowlisted view, never the reader. */
export async function saveCardImage(
  preview: CardImagePreview,
  permitted: boolean,
  nativeView?: RefObject<ComponentRef<typeof View> | null>,
): Promise<string> {
  requireCardImageConsent(preview.document, permitted);
  const expectedView = nativeView?.current;
  if (!expectedView) throw new Error("Prepare the image before exporting.");
  function requireOriginalView() {
    if (nativeView?.current !== expectedView)
      throw new Error(
        "The image view changed. Reopen the preview before exporting.",
      );
  }
  // A fixed app-owned identity survives runtime restart. Never scan SDK caches.
  const file = new File(Paths.cache, "noodlepip-card-image-export-v1.png");
  const release = acquireImageExport();
  function retire() {
    if (file.info().exists) file.delete();
    if (file.info().exists)
      throw new Error("Temporary image cleanup could not be confirmed.");
  }
  let cleanupFailed = false;
  let wrote = false;
  try {
    retire(); // Refuse before capture when an earlier process left a blocked file.
    const available = await Sharing.isAvailableAsync();
    requireOriginalView();
    if (!available)
      throw new Error(
        "Image sharing is not available on this device. Use the text equivalent instead.",
      );
    // Installed SDK base64 paths allocate no SDK tmpfile. Native capture/bridge
    // memory is still outside this encoded-file admission budget.
    const encoded = await captureRef(expectedView, {
      format: "png",
      width: 1080,
      height: 1350,
      result: "base64",
    });
    requireOriginalView();
    const size = imageExportBase64Size(encoded);
    wrote = true; // A rejected write may have left a partial fixed file.
    await file.write(encoded, { encoding: "base64" });
    const info = file.info();
    if (!info.exists || info.size !== size)
      throw new Error("The temporary card image could not be verified.");
    requireOriginalView();
    await Sharing.shareAsync(file.uri, {
      mimeType: "image/png",
      UTI: "public.png",
      dialogTitle: "Keep your Noodlepip card image",
    });
  } finally {
    try {
      if (wrote) retire();
    } catch {
      cleanupFailed = true;
    } finally {
      release();
    }
  }
  return cleanupFailed
    ? "Share sheet closed. Noodlepip cannot confirm whether the image was saved. Temporary image cleanup could not be confirmed."
    : "Share sheet closed. Noodlepip cannot confirm whether the image was saved.";
}
