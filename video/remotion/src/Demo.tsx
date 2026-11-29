// Flipside demo. All footage and callout text is real output from this repo (see STATUS.md); users are SIMULATED.
// Voice: ElevenLabs (Brian, eleven_multilingual_v2), one file per scene in public/vo/.
import React from "react";
import {
  AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, Series, interpolate, spring, staticFile,
  useCurrentFrame, useVideoConfig,
} from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const { fontFamily: SANS } = loadInter();
const { fontFamily: MONO } = loadMono();
const BG = "#0b0f14", FG = "#e8edf2", DIM = "#8a96a3", ACCENT = "#3ddc97", RED = "#ff5c5c";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

// Scene lengths in frames (30 fps) = voice length + a short breath.
const VO = [
  "Self-hosted Flagsmith is free. Change requests and audit logs are not. So any agent holding your key can flip production, and nobody sees who it hits. This is Flipside.",
  "Here's Claude Code. I ask it to turn on new checkout for pro users. It doesn't touch the flag. It runs the Flipside preview instead. Flagsmith evaluates ten simulated users as they are now, then again inside a throwaway clone of the environment, with the change applied. Three of ten flip. That table becomes the pull request. And nothing in Flagsmith has changed yet.",
  "A teammate reviews it, and merges. That merge is the approval. Only now does apply run. It confirms the merge, checks that nothing drifted, flips the flag, and re-checks all ten users against the table.",
  "In the dashboard, the pro users override is now live.",
  "Now someone edits a different flag by hand, after its pull request was already approved. When that change is applied, Flipside spots the drift, names the exact field, and refuses. And the earlier change? One command rolls it back to the exact snapshot.",
  "The dashboard agrees. Back to exactly how it was.",
  "Every step runs through the Flagsmith CLI, on self-hosted Flagsmith, with no LLM inside the scripts. A headless Claude Code run opened a pull request on its own, in about two thousand output tokens. Flipside. See who's on the flip side, before you flip.",
];
const LEN = [360, 750, 480, 135, 510, 120, 630];
export const TOTAL = LEN.reduce((a, b) => a + b, 0);
const VO_DELAY = 8;

const Backdrop: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{
      background: `radial-gradient(circle at ${30 + 20 * Math.sin(f / 200)}% ${30 + 15 * Math.cos(f / 260)}%, #12312a 0%, ${BG} 55%)`,
    }} />
  );
};

// Caption: the scene's sentences, each shown for a share of the voice length proportional to its characters.
const Caption: React.FC<{ text: string; voFrames: number }> = ({ text, voFrames }) => {
  const f = useCurrentFrame() - VO_DELAY;
  const parts = text.match(/[^.?!]+[.?!]+/g) ?? [text];
  const total = parts.reduce((a, p) => a + p.length, 0);
  let t = 0, cur = "";
  for (const p of parts) { const d = (p.length / total) * voFrames; if (f >= t) cur = p.trim(); t += d; }
  if (f < 0 || f > voFrames + 10) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 26 }}>
      <div style={{
        fontFamily: SANS, fontSize: 24, fontWeight: 500, color: FG, background: "rgba(5,8,12,0.78)",
        padding: "8px 18px", borderRadius: 10, maxWidth: 1040, textAlign: "center", lineHeight: 1.35,
      }}>{cur}</div>
    </AbsoluteFill>
  );
};

const Window: React.FC<{ children: React.ReactNode; title: string }> = ({ children, title }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 40 }}>
      <div style={{
        width: 1280 * 0.8, height: 720 * 0.8 + 34, borderRadius: 14, overflow: "hidden", background: "#1e1e2e",
        boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08)",
        opacity: s, scale: String(0.94 + 0.06 * s), translate: `0px ${(1 - s) * 30}px`,
      }}>
        <div style={{ height: 34, display: "flex", alignItems: "center", gap: 8, padding: "0 14px", background: "#15151f" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />)}
          <div style={{ fontFamily: MONO, fontSize: 13, color: DIM, marginLeft: 12 }}>{title}</div>
        </div>
        <div style={{ position: "relative", width: "100%", height: 720 * 0.8 }}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};

// A card that springs in at `at` frames and holds; lines are real output.
const Callout: React.FC<{ at: number; lines: string[]; color?: string; label: string; top?: number }> = ({ at, lines, color = ACCENT, label, top = 70 }) => {
  const f = useCurrentFrame() - at;
  const { fps } = useVideoConfig();
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 14, stiffness: 120 } });
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", padding: `${top}px 40px 0 0` }}>
      <div style={{
        background: "rgba(8,12,16,0.94)", border: `1.5px solid ${color}`, borderRadius: 12, padding: "14px 20px",
        boxShadow: `0 0 40px ${color}44`, opacity: Math.min(1, s), scale: String(0.85 + 0.15 * s),
        translate: `${(1 - s) * 40}px 0px`, maxWidth: 700,
      }}>
        <div style={{ fontFamily: SANS, fontSize: 13, letterSpacing: 2, color, fontWeight: 700, marginBottom: 6 }}>{label}</div>
        {lines.map((l) => <div key={l} style={{ fontFamily: MONO, fontSize: 19, color: FG, lineHeight: 1.45 }}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};

const Stamp: React.FC<{ at: number; text: string; color: string; until?: number }> = ({ at, text, color, until = 1e9 }) => {
  const f = useCurrentFrame() - at;
  const { fps } = useVideoConfig();
  if (f < 0 || f + at > until) return null;
  const s = spring({ frame: f, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-end", padding: "0 0 110px 90px" }}>
      <div style={{
        fontFamily: SANS, fontWeight: 900, fontSize: 64, color, border: `5px solid ${color}`, borderRadius: 12,
        padding: "2px 22px", rotate: "-8deg", scale: String(2 - s), opacity: Math.min(1, s), background: "rgba(8,12,16,0.7)",
      }}>{text}</div>
    </AbsoluteFill>
  );
};

const Screenshot: React.FC<{ src: string; dur: number }> = ({ src, dur }) => {
  const f = useCurrentFrame();
  return (
    <Window title="Flagsmith dashboard · localhost:8000">
      <Img src={staticFile(src)} style={{
        width: "100%", height: "100%", objectFit: "cover",
        scale: String(interpolate(f, [0, dur], [1, 1.08], clamp)), translate: `${interpolate(f, [0, dur], [0, -20], clamp)}px 0px`,
      }} />
    </Window>
  );
};

const Footage: React.FC<{ src: string; rate: number; title: string }> = ({ src, rate, title }) => (
  <Window title={title}>
    <OffthreadVideo src={staticFile(src)} playbackRate={rate} muted style={{ width: "100%", height: "100%" }} />
  </Window>
);

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const line = (text: string, at: number, out: number, color = FG) => (
    <div style={{
      fontFamily: SANS, fontWeight: 700, fontSize: 52, color, letterSpacing: -1,
      opacity: interpolate(f, [at, at + 12, out, out + 10], [0, 1, 1, 0], clamp),
      translate: `0px ${interpolate(f, [at, at + 18], [24, 0], { ...clamp, easing: ease })}px`,
    }}>{text}</div>
  );
  const logo = spring({ frame: f - 255, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 14 }}>
        {line("Self-hosted Flagsmith is free.", 8, 240)}
        {line("Change requests & audit logs aren't.", 60, 240, DIM)}
        {line("Any agent with your key can flip production.", 130, 240, RED)}
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: logo, scale: String(0.9 + 0.1 * logo) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{
            width: 76, height: 42, borderRadius: 21, background: ACCENT, position: "relative",
            boxShadow: `0 0 40px ${ACCENT}88`,
          }}>
            <div style={{
              position: "absolute", top: 4, width: 34, height: 34, borderRadius: 17, background: BG,
              left: interpolate(f, [275, 300], [4, 38], { ...clamp, easing: ease }),
            }} />
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 92, color: FG, letterSpacing: -3 }}>Flipside</div>
        </div>
        <div style={{ fontFamily: SANS, fontSize: 28, color: DIM, marginTop: 10 }}>See who's on the flip side before you flip.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stat = (big: string, small: string, i: number) => {
    const s = spring({ frame: f - 20 - i * 12, fps, config: { damping: 200 } });
    return (
      <div key={big} style={{
        opacity: s, translate: `0px ${(1 - s) * 30}px`, background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "18px 22px", width: 280,
      }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 32, color: ACCENT, whiteSpace: "nowrap" }}>{big}</div>
        <div style={{ fontFamily: SANS, fontSize: 16, color: DIM, marginTop: 4 }}>{small}</div>
      </div>
    );
  };
  const end = interpolate(f, [440, 470], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 30, paddingBottom: 50 }}>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 56, color: FG, letterSpacing: -2 }}>Flipside</div>
      <div style={{ display: "flex", gap: 18 }}>
        {stat("0 LLM calls", "in the scripts: bash + jq + Flagsmith CLI v2", 0)}
        {stat("2,052", "output tokens for a full headless propose run (9 turns)", 1)}
        {stat("1 command", "to revert, refused on drift", 2)}
      </div>
      <div style={{ fontFamily: MONO, fontSize: 20, color: FG, opacity: end }}>github.com/Anurag7010/flipside</div>
      <div style={{ fontFamily: SANS, fontSize: 16, color: DIM, opacity: end }}>
        Toggle Wars · Tracks T4 · T3 · T2 · self-hosted Flagsmith · sample users are SIMULATED
      </div>
    </AbsoluteFill>
  );
};

const VO_FRAMES = [329, 706, 442, 106, 463, 92, 575]; // ElevenLabs durations × 30

export const Demo: React.FC = () => {
  const scenes: React.ReactNode[] = [
    <Hook />,
    <>
      <Footage src="t1.mp4" rate={1.62} title="claude code · flipside preview" />
      <Callout at={400} label="WHO FLIPS · PR BODY" lines={["3 of 10 users flip", "flipping users: plan=pro (all 3)"]} />
      <Callout at={640} top={250} label="FLAGSMITH, AFTER PREVIEW" lines={["enabled=false segment_overrides=0"]} color={DIM} />
    </>,
    <>
      <Footage src="t2.mp4" rate={1.4} title="apply.sh · after merge" />
      <Stamp at={40} text="MERGED" color={ACCENT} />
      <Callout at={300} label="APPLY" lines={["no drift (hash 291a6901e2c0)", "verified: 10/10 users match the PR table"]} />
    </>,
    <Screenshot src="d2-override.png" dur={LEN[3]} />,
    <>
      <Series>
        <Series.Sequence durationInFrames={90}><Screenshot src="d3-edit.png" dur={90} /></Series.Sequence>
        <Series.Sequence durationInFrames={LEN[4] - 90}><Footage src="t3.mp4" rate={2.0} title="apply.sh · after a dashboard edit" /></Series.Sequence>
      </Series>
      <Callout at={150} color={RED} label="APPLY REFUSED · EXIT 3" lines={['DRIFT: default.value was "Hand Edit",', 'now "Quick fix from the dashboard". Refusing.']} />
      <Stamp at={175} text="REFUSED" color={RED} until={340} />
      <Callout at={360} top={250} label="REVERT" lines={["reverted: new-checkout in Development", "matches the pre-apply snapshot"]} />
    </>,
    <Screenshot src="d5-reverted.png" dur={LEN[5]} />,
    <Outro />,
  ];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Backdrop />
      <Series>
        {scenes.map((node, i) => (
          <Series.Sequence key={i} durationInFrames={LEN[i]}>
            <FadeWrap len={LEN[i]}>{node}</FadeWrap>
            <Sequence from={VO_DELAY}><Audio src={staticFile(`vo/${i}.mp3`)} /></Sequence>
            <Caption text={VO[i]} voFrames={VO_FRAMES[i]} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};

const FadeWrap: React.FC<{ len: number; children: React.ReactNode }> = ({ len, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, 10, len - 10, len], [0, 1, 1, 0], clamp) }}>{children}</AbsoluteFill>;
};
