import * as Font from "expo-font";
import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";
import {
  cardImageFontFamily,
  layoutCardImage,
  requireCardImageConsent,
  type CardImageDocument,
  type CardImageLayout,
} from "../domain/card-image";

import { acquireImageExport, assertImageExportSize } from "./image-cache";

export interface CardImagePreview {
  readonly document: CardImageDocument;
  readonly layout: CardImageLayout | null;
  readonly uri: string | null;
  readonly blob: Blob | null;
}

/** Uses only the bundled OFL font and locally generated original geometry. */
export async function prepareCardImage(
  document: CardImageDocument,
): Promise<CardImagePreview> {
  const release = acquireImageExport();
  try {
    await Font.loadAsync({
      [cardImageFontFamily]: require("../../assets/fonts/AtkinsonHyperlegible-Regular.ttf"),
    });
    await globalThis.document.fonts.load(`38px "${cardImageFontFamily}"`);
    const canvas = globalThis.document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context)
      throw new Error(
        "Card images are not available in this browser. Use the text equivalent instead.",
      );
    const layout = layoutCardImage(document, (text, size) => {
      context.font = `${size}px "${cardImageFontFamily}"`;
      return context.measureText(text).width;
    });
    context.fillStyle = "#F7F5ED";
    context.fillRect(0, 0, 1080, 1350);
    context.fillStyle = "#E7AB65";
    context.beginPath();
    context.ellipse(972, 105, 22, 15, -0.5, 0, Math.PI * 2);
    context.fill();
    context.fillRect(80, 137, 76, 4);
    context.fillStyle = "#173F35";
    context.textBaseline = "top";
    for (const line of layout.lines) {
      context.font = `${line.fontSize}px "${cardImageFontFamily}"`;
      context.fillText(line.text, 80, line.top);
    }
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) =>
          value
            ? resolve(value)
            : reject(new Error("Could not prepare the card image.")),
        "image/png",
      ),
    );
    assertImageExportSize(blob.size);
    return Object.freeze({
      document,
      layout,
      uri: canvas.toDataURL("image/png"),
      blob,
    });
  } finally {
    release();
  }
}

/** A browser request is observable; whether the user kept the file is not. */
export async function saveCardImage(
  preview: CardImagePreview,
  permitted: boolean,
  _nativeView?: RefObject<ComponentRef<typeof View> | null>,
): Promise<string> {
  requireCardImageConsent(preview.document, permitted);
  if (!preview.blob) throw new Error("Prepare the image before exporting.");
  assertImageExportSize(preview.blob.size);
  const release = acquireImageExport();
  let url: string | null = null;
  let link: HTMLAnchorElement | null = null;
  try {
    url = URL.createObjectURL(preview.blob);
    link = globalThis.document.createElement("a");
    link.href = url;
    link.download = "noodlepip-card.png";
    globalThis.document.body.appendChild(link);
    link.click();
  } finally {
    try {
      link?.remove();
    } finally {
      // Allow the browser to consume the initiated request before releasing our
      // temporary reference. This does not erase a Blob already held elsewhere.
      if (url) {
        const ownedUrl = url;
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
        try {
          URL.revokeObjectURL(ownedUrl);
        } finally {
          release();
        }
      } else release();
    }
  }
  return "Card image download requested. The browser cannot confirm that the file was saved.";
}
