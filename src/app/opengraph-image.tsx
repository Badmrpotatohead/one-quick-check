import { ImageResponse } from "next/og";

export const alt =
  "A plain security gate reading: Human Verification Required. I am not a robot.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The share card stays in character: it shows the innocent gate and nothing
 * else, so a link posted anywhere looks like one quick check.
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#F1F5F9",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 860,
            padding: "52px 56px",
            backgroundColor: "#FFFFFF",
            border: "2px solid #CBD5E1",
            borderRadius: 24,
            boxShadow: "0 8px 30px rgba(15, 23, 42, 0.10)",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 50,
              fontWeight: 700,
              color: "#0F172A",
              letterSpacing: -1,
            }}
          >
            Human Verification Required
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 14,
              fontSize: 27,
              color: "#475569",
            }}
          >
            Please complete one quick check to view this submission.
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 40,
              padding: "30px 34px",
              backgroundColor: "#F8FAFC",
              border: "2px solid #CBD5E1",
              borderRadius: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  width: 58,
                  height: 58,
                  backgroundColor: "#FFFFFF",
                  border: "4px solid #94A3B8",
                  borderRadius: 8,
                }}
              />
              <div
                style={{
                  display: "flex",
                  marginLeft: 28,
                  fontSize: 38,
                  fontWeight: 600,
                  color: "#0F172A",
                }}
              >
                I am not a robot
              </div>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 22,
                letterSpacing: 2,
                color: "#475569",
              }}
            >
              V2.4
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 34,
            fontSize: 24,
            color: "#475569",
          }}
        >
          One Quick Check · 12 Days of [weird] Workflows
        </div>
      </div>
    ),
    size,
  );
}
