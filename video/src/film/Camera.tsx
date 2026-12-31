import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useCurrentFrame } from "remotion";
import { FPS, HEIGHT, WIDTH } from "../timing";
import { FONT_SANS, THEME, type ThemeMode } from "../theme";

/** Film frame offset where the current shot starts so background motion stays continuous across cuts. */
export const ShotStart = createContext(0);

export const Stage: React.FC<{
  children?: ReactNode;
  mode?: ThemeMode;
  color?: string;
  dots?: number;
  style?: CSSProperties;
}> = ({ children, mode = "light", color, dots = 0.65, style }) => {
  const t = (useCurrentFrame() + useContext(ShotStart)) / FPS;
  const tokens = THEME[mode];
  const dotColor =
    mode === "light" ? "rgba(56, 102, 65, 0.11)" : "rgba(167, 201, 87, 0.10)";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: color ?? tokens.background,
        fontFamily: FONT_SANS,
        color: tokens.foreground,
        ...style,
      }}
    >
      {dots > 0 && (
        <div
          style={{
            position: "absolute",
            inset: -60,
            opacity: dots,
            backgroundImage: `radial-gradient(circle, ${dotColor} 1.1px, transparent 1.7px)`,
            backgroundSize: "48px 48px",
            backgroundPosition: `${(t * 8) % 48}px ${(t * 3) % 48}px`,
            WebkitMaskImage:
              "radial-gradient(75% 85% at 50% 50%, transparent 28%, #000 100%)",
          }}
        />
      )}
      {children}
    </div>
  );
};

export interface CameraView {
  x: number;
  y: number;
  zoom: number;
  /** Tiny constant angle (e.g. 0.02) avoids browser subpixel text jitter on slow zooms. */
  rotate?: number;
}

export const Camera: React.FC<
  CameraView & { children: ReactNode; style?: CSSProperties }
> = ({ x, y, zoom, rotate = 0, children, style }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      transformOrigin: "0 0",
      transform: `translate(${WIDTH / 2}px, ${HEIGHT / 2}px) rotate(${rotate}deg) scale(${zoom}) translate(${-x}px, ${-y}px)`,
      ...style,
    }}
  >
    {children}
  </div>
);

export const At: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  anchor?: [number, number];
  opacity?: number;
  z?: number;
  children: ReactNode;
  style?: CSSProperties;
}> = ({
  x,
  y,
  scale = 1,
  rotate = 0,
  anchor = [0, 0],
  opacity = 1,
  z,
  children,
  style,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transformOrigin: "0 0",
      transform: `rotate(${rotate}deg) scale(${scale})`,
      opacity,
      zIndex: z,
      ...style,
    }}
  >
    <div
      style={{
        transform: `translate(${-anchor[0] * 100}%, ${-anchor[1] * 100}%)`,
        width: "max-content",
      }}
    >
      {children}
    </div>
  </div>
);
