import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { body } from "../fonts";

/** Subscribe pill that springs in, gets clicked by a cursor, and rings the bell. */
export const SubscribeButton: React.FC<{ delay?: number }> = ({ delay = 8 }) => {
  const frame = useCurrentFrame() - delay;
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 12, stiffness: 140 } });
  const clickAt = 30;
  const clicked = frame >= clickAt;
  const press = interpolate(frame, [clickAt - 3, clickAt, clickAt + 5], [1, 0.9, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursor = spring({ frame: frame - 10, fps, config: { damping: 16 } });
  const bell = clicked ? Math.sin((frame - clickAt) * 1.4) * 22 * Math.exp(-(frame - clickAt) / 14) : 0;
  const ripple = clicked ? (frame - clickAt) / 18 : 0;

  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 470 }}>
      <div
        style={{
          position: "relative",
          transform: `translateY(${(1 - enter) * 260}px) scale(${press})`,
          opacity: enter,
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "30px 56px",
          borderRadius: 999,
          background: clicked ? "#2b2b2b" : "#e62117",
          boxShadow: clicked ? "0 10px 40px rgba(0,0,0,0.5)" : "0 10px 50px rgba(230,33,23,0.6)",
          fontFamily: body,
          fontWeight: 900,
          fontSize: 52,
          color: clicked ? "#bbbbbb" : "#ffffff",
          letterSpacing: 2,
        }}
      >
        {ripple > 0 && ripple < 1 ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 999,
              border: "6px solid #ffffff",
              opacity: 1 - ripple,
              transform: `scale(${1 + ripple * 0.35})`,
            }}
          />
        ) : null}
        {clicked ? "SUBSCRIBED" : "SUBSCRIBE"}
        <svg width="52" height="52" viewBox="0 0 24 24" style={{ transform: `rotate(${bell}deg)`, transformOrigin: "50% 10%" }}>
          <path
            fill="currentColor"
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"
          />
        </svg>
        {/* Cursor */}
        <svg
          width="70"
          height="70"
          viewBox="0 0 24 24"
          style={{
            position: "absolute",
            right: -20 + (1 - cursor) * -300,
            bottom: -50 + (1 - cursor) * -260,
            opacity: cursor,
            transform: `scale(${clicked ? press : 1})`,
            filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.6))",
          }}
        >
          <path fill="#fff" stroke="#000" strokeWidth="1.2" d="M5 2l14 11-6.5 1 3.8 7.2-2.6 1.4-3.9-7.3L5 20z" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};
