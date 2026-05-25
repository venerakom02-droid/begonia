import { ImageResponse } from "next/og";

/* ──────────────────────────────────────────────
 * БегоНия Venus — favicon (32×32)
 * ──────────────────────────────────────────────
 *
 * Динамический favicon по конвенции Next.js App Router.
 * Буква «Б» золотом (#c9a44a) на тёмно-зелёном фоне (#0e1410),
 * шрифт display из палитры сайта (Cormorant Garamond подгружается
 * Google Fonts, в edge-окружении Next подменяется на serif fallback).
 *
 * Заменяет дефолтный Next.js favicon (бывший `app/favicon.ico`).
 * Когда Венера пришлёт настоящий логотип в виде PNG/SVG — просто
 * заменим этот файл на статический `app/icon.png` или `app/icon.svg`.
 */

export const runtime = "edge";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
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
          border: "2px solid #c9a44a",
          borderRadius: 6,
          color: "#c9a44a",
          fontSize: 22,
          fontWeight: 700,
          fontFamily: "serif",
          lineHeight: 1,
          paddingBottom: 2,
        }}
      >
        Б
      </div>
    ),
    { ...size },
  );
}
