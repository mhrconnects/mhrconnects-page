// Area of a 1080x1920 frame that TikTok, Instagram Reels and YouTube Shorts
// don't cover with their own UI (top bar, right-side buttons, bottom caption/
// username area). All text overlays stay inside this box.
export const SAFE = {
  top: 260,
  bottom: 1420, // keep the bottom ~500px clear
  left: 90,
  right: 930, // keep the right ~150px clear for like/comment/share buttons
} as const;
export const SAFE_WIDTH = SAFE.right - SAFE.left;
