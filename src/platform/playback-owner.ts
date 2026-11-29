/** One foreground media owner, shared by video, narration and voice samples. */
let owner: { stop: () => void } | null = null;
export function claimPlayback(stop: () => void) {
  const previous = owner;
  const own = { stop };
  owner = own;
  try {
    previous?.stop();
  } catch {
    /* A failed old player must not retain ownership. */
  }
  return {
    isCurrent: () => owner === own,
    release: () => {
      if (owner === own) owner = null;
    },
  };
}
