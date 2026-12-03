export type BlockPair = { blocker_id: string; blocked_id: string };

/** A block suspends communication in both directions until the blocker removes it. */
export function pairBlocked(blocks: BlockPair[], first: string, second: string) {
  return blocks.some((b) =>
    (b.blocker_id === first && b.blocked_id === second) ||
    (b.blocker_id === second && b.blocked_id === first),
  );
}
