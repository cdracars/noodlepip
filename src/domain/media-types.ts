/** Presentation metadata stays outside the portable personal library. */
export interface VideoLesson {
  readonly id: string;
  readonly ideaId: string;
  readonly title: string;
  readonly kind: "original" | "source";
  readonly summary: string;
  readonly attribution: string;
  readonly sourceUrl: string;
  readonly license: string;
  readonly durationSeconds?: number;
  readonly asset?: "selection" | "infrared" | "contrast" | "seasons";
  readonly youtubeId?: string;
  readonly transcriptKind: "transcript" | "viewing-guide";
  /** Evidence pointer required before a publisher entry can claim a full transcript. */
  readonly verifiedTranscriptUrl?: string;
  readonly transcript: readonly {
    readonly start: number;
    readonly end: number;
    readonly text: string;
  }[];
}
