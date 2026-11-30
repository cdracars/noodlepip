import * as Font from "expo-font";
import * as Sharing from "expo-sharing";
import { File } from "expo-file-system";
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
  const available = await Sharing.isAvailableAsync();
  requireOriginalView();
  if (!available)
    throw new Error(
      "Image sharing is not available on this device. Use the text equivalent instead.",
    );
  const uri = await captureRef(expectedView, {
    format: "png",
    width: 1080,
    height: 1350,
    result: "tmpfile",
  });
  let cleanupFailed = false;
  try {
    requireOriginalView();
    await Sharing.shareAsync(uri, {
      mimeType: "image/png",
      UTI: "public.png",
      dialogTitle: "Keep your Noodlepip card image",
    });
  } finally {
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
      cleanupFailed = file.exists;
    } catch {
      cleanupFailed = true;
    }
  }
  return cleanupFailed
    ? "Share sheet closed. Noodlepip cannot confirm whether the image was saved. Temporary image cleanup could not be confirmed."
    : "Share sheet closed. Noodlepip cannot confirm whether the image was saved.";
}
