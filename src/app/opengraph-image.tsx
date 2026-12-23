import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TokenTrim: LLM Cost Optimizer";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#0b1220",
          color: "#ffffff",
        }}
      >
        <div style={{ fontSize: 40, color: "#34d399" }}>TokenTrim</div>
        <div style={{ fontSize: 76, marginTop: 24 }}>Cut your LLM API bill</div>
        <div style={{ fontSize: 34, marginTop: 24, color: "#cbd5e1" }}>
          Free cost analysis. No login.
        </div>
      </div>
    ),
    size
  );
}