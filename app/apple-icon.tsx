import { ImageResponse } from "next/og";

/* ──────────────────────────────────────────────
 * БегоНия Venus — apple-touch-icon (180×180)
 * ──────────────────────────────────────────────
 *
 * Иконка для добавления сайта на главный экран iOS.
 * Та же стилистика что в `app/icon.tsx`: «Б» золотом на тёмно-зелёном,
 * но крупнее и с более выраженной золотой рамкой.
 */

export const runtime = "edge";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          background: "#0e1410",
          border: "8px solid #c9a44a",
          borderRadius: 36,
          color: "#c9a44a",
          fontSize: 120,
          fontWeight: 700,
          fontFamily: "serif",
          lineHeight: 1,
          paddingBottom: 8,
        }}
      >
        Б
      </div>
    ),
    { ...size },
  );
}
