/** Bundled source facts; never derive years from author lifetimes or deck dates. */
export interface SourcePublication {
  publicationYear: number;
  publicationYearBasis: string;
  publicationYearEvidenceUrl: `https://${string}`;
}

export const sourcePublicationYears: Readonly<
  Record<string, SourcePublication>
> = {
  "story-release-c-emerson-independent-judgment": {
    publicationYear: 1841,
    publicationYearBasis: "First publication of Self-Reliance (English)",
    publicationYearEvidenceUrl:
      "https://archive.org/download/emersonralessays00emerrich/page/n8/mode/1up",
  },
  "story-release-c-bacon-four-idols": {
    publicationYear: 1858,
    publicationYearBasis:
      "English translation edition; Spedding/Ellis/Heath volume IV; earlier publication unverified, initial translator unresolved",
    publicationYearEvidenceUrl:
      "https://archive.org/download/worksfrancisbac05heatgoog/page/n8.jpg",
  },
  "story-release-c-james-pragmatic-decisions": {
    publicationYear: 1907,
    publicationYearBasis:
      "First publication of Pragmatism (English); 1922 impression history",
    publicationYearEvidenceUrl:
      "https://archive.org/download/pragmatismnewnam00jame/page/n7/mode/1up",
  },
  "story-release-c-wallas-stages-of-thought": {
    publicationYear: 1926,
    publicationYearBasis: "First publication of The Art of Thought (English)",
    publicationYearEvidenceUrl:
      "https://archive.org/download/theartofthought/page/n1.jpg",
  },
};
