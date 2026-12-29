import React from "react";
import { BODY_FONT, COLORS, TITLE_FONT } from "../utils/fonts";

export interface PillBadgeProps {
  /** Horizontal centre of the badge (in the coordinate space of the parent). */
  x: number;
  /** Top edge of the main pill. */
  y: number;
  text: string;
  /** Border colour (hex). */
  color: string;
  subLabel?: string;
  icon?: React.ReactNode;
  scale?: number;
  opacity?: number;
  fontSize?: number;
  weight?: 600 | 700 | 800;
  textColor?: string;
  subColor?: string;
}

/**
 * High-contrast Bengali pill badge: white pill, 3px coloured border, radius 999,
 * soft elevation shadow. The browser sizes the pill from the text, so it never overflows.
 */
export const PillBadge: React.FC<PillBadgeProps> = ({
  x,
  y,
  text,
  color,
  subLabel,
  icon,
  scale = 1,
  opacity = 1,
  fontSize = 42,
  weight = 700,
  textColor = COLORS.slate,
  subColor = COLORS.slateSoft,
}) => {
  if (scale <= 0 || opacity <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 500,
        top: y,
        width: 1000,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        transform: `scale(${scale})`,
        transformOrigin: "50% 50%",
        opacity,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 30px 12px",
          borderRadius: 999,
          border: `3px solid ${color}`,
          background: "#FFFFFF",
          boxShadow: "0 12px 28px rgba(30, 41, 59, 0.12)",
          fontFamily: TITLE_FONT,
          fontWeight: weight,
          fontSize,
          lineHeight: 1.25,
          color: textColor,
          whiteSpace: "nowrap",
        }}
      >
        {icon}
        {text}
      </div>
      {subLabel ? (
        <div
          style={{
            fontFamily: BODY_FONT,
            fontWeight: 600,
            fontSize: 26,
            lineHeight: 1.3,
            color: subColor,
            background: "rgba(255, 255, 255, 0.92)",
            border: `2px solid ${color}66`,
            borderRadius: 999,
            padding: "4px 18px",
            whiteSpace: "nowrap",
          }}
        >
          {subLabel}
        </div>
      ) : null}
    </div>
  );
};

/** 44px crossed-out spoon icon (used by the "no stirring needed" badge). */
export const CrossedSpoonIcon: React.FC = () => (
  <svg width={44} height={44} viewBox="0 0 44 44" style={{ display: "block", flexShrink: 0 }}>
    <circle cx="22" cy="22" r="20" fill="none" stroke={COLORS.coral} strokeWidth={3.5} />
    <g transform="rotate(-45 22 22)">
      <ellipse cx="22" cy="13" rx="7" ry="9.5" fill="#64748B" />
      <rect x="19.5" y="20" width="5" height="17" rx="2.5" fill="#64748B" />
    </g>
    <line x1="8.5" y1="8.5" x2="35.5" y2="35.5" stroke={COLORS.coral} strokeWidth={3.5} strokeLinecap="round" />
  </svg>
);

/** Dense 5×5 dot cluster icon (high concentration). */
export const DenseDotsIcon: React.FC = () => (
  <svg width={44} height={44} viewBox="0 0 44 44" style={{ display: "block", flexShrink: 0 }}>
    {Array.from({ length: 25 }, (_, i) => {
      const r = Math.floor(i / 5);
      const c = i % 5;
      return <circle key={i} cx={6 + c * 8} cy={6 + r * 8} r={3.1} fill={COLORS.ink} />;
    })}
  </svg>
);

/** Sparse dots icon (low concentration). */
export const SparseDotsIcon: React.FC = () => (
  <svg width={44} height={44} viewBox="0 0 44 44" style={{ display: "block", flexShrink: 0 }}>
    {[
      [8, 9],
      [33, 7],
      [21, 21],
      [9, 34],
      [34, 33],
    ].map(([cx, cy], i) => (
      <circle key={i} cx={cx} cy={cy} r={3.6} fill={COLORS.mid} />
    ))}
  </svg>
);

/** Four-point celebration star used for the final sparkles. */
export const StarPath = "M0,-12 L3,-3 L12,0 L3,3 L0,12 L-3,3 L-12,0 L-3,-3 Z";
