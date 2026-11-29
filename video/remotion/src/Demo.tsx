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
// Motion law: only what flips moves; everything else holds still.
const ease = Easing.bezier(0.16, 1, 0.3, 1); // enter: fast arrival, long settle
const easeMove = Easing.bezier(0.65, 0, 0.35, 1); // move: on-screen state change
const enter = (f: number, at: number, dur = 15) => interpolate(f, [at, at + dur], [0, 1], { ...clamp, easing: ease });

// Scene lengths in frames (30 fps) = voice length + a short breath.
const VO = [
  "Self-hosted Flagsmith is free. Change requests and audit logs are not. So any agent holding your key can flip production, and nobody sees who it hits. This is Flipside.",
  "Flipside is an Agent Skill. Your agent proposes a flag change. Flipside turns it into a pull request that shows who flips. A human merges. Only then does the change go live. And every change can be undone.",
  "Here's Claude Code. I ask it to turn on new checkout for pro users. It doesn't touch the flag. It runs the Flipside preview instead. Flagsmith evaluates ten simulated users as they are now, then again inside a throwaway clone of the environment, with the change applied. Three of ten flip. That table becomes the pull request. And nothing in Flagsmith has changed yet.",
  "On GitHub, the pull request carries the table. The reviewer sees exactly who flips, before anyone approves.",
  "A teammate reviews it, and merges. That merge is the approval. Only now does apply run. It confirms the merge, checks that nothing drifted, flips the flag, and re-checks all ten users against the table.",
  "In the dashboard, the pro users override is now live.",
  "Now someone edits a different flag by hand, after its pull request was already approved. When that change is applied, Flipside spots the drift, names the exact field, and refuses. And the earlier change? One command rolls it back to the exact snapshot.",
  "The dashboard agrees. Back to exactly how it was.",
  "Built for Track Four: Flagsmith Agent Skills. Every step runs through the Flagsmith CLI, with no LLM inside the scripts. A full headless run opened its pull request in about two thousand output tokens. Flipside. See who's on the flip side, before you flip.",
];
const LEN = [360, 450, 750, 270, 480, 135, 510, 120, 600];
const AUDIO = ["0", "how", "1", "pr", "2", "3", "4", "5", "6"];
const CHAPTER = ["", "How it works", "01 · Propose", "01 · Propose", "02 · Approve & apply", "02 · Approve & apply", "03 · Drift refused, then revert", "03 · Drift refused, then revert", ""];
export const TOTAL = LEN.reduce((a, b) => a + b, 0);
const VO_DELAY = 8;

const Backdrop: React.FC = () => <AbsoluteFill style={{ background: BG }} />;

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
  const s = enter(f, 0, 14);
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
  const s = enter(f, 0, 12);
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", padding: `${top}px 40px 0 0` }}>
      <div style={{
        background: "rgba(8,12,16,0.94)", border: `1.5px solid ${color}`, borderRadius: 12, padding: "14px 20px",
        boxShadow: `0 10px 30px rgba(0,0,0,0.5)`, opacity: s,
        translate: `${(1 - s) * 24}px 0px`, maxWidth: 700,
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
  const s = interpolate(f, [0, 6], [0, 1], { ...clamp, easing: Easing.bezier(0.7, 0, 0.84, 0) });
  return (
    <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-end", padding: "0 0 110px 90px" }}>
      <div style={{
        fontFamily: SANS, fontWeight: 900, fontSize: 64, color, border: `5px solid ${color}`, borderRadius: 12,
        padding: "2px 22px", rotate: "-8deg", scale: String(1.4 - 0.4 * s), opacity: s, background: "rgba(8,12,16,0.7)",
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

const FACTS: [string, string][] = [
  ["agent", "Claude Code · claude-opus-5-5"],
  ["tokens", "2,052 output · 9 turns (headless)"],
  ["scripts", "bash + jq + Flagsmith CLI · no LLM"],
  ["safety", "merge = approval · drift = refuse"],
  ["undo", "one command: revert.sh <id>"],
  ["runs on", "self-hosted Flagsmith"],
  ["users", "10 SIMULATED sample identities"],
  ["repo", "github.com/Anurag7010/flipside"],
];
// Outro: the message on the left, a spec sheet on the right; the toggle flips last.
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const left = enter(f, 0, 15);
  const right = enter(f, 10, 15);
  const knob = interpolate(f, [440, 452], [4, 38], { ...clamp, easing: easeMove });
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", padding: "0 90px 60px", gap: 70 }}>
      <div style={{ flex: 1, opacity: left }}>
        <div style={{ fontFamily: SANS, fontSize: 15, fontWeight: 700, letterSpacing: 3, color: ACCENT, marginBottom: 18 }}>TRACK 4 · FLAGSMITH AGENT SKILLS</div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 20 }}>
          <div style={{ width: 76, height: 42, borderRadius: 21, background: knob > 20 ? ACCENT : "#2a333d", position: "relative" }}>
            <div style={{ position: "absolute", top: 4, left: knob, width: 34, height: 34, borderRadius: 17, background: FG }} />
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 64, color: FG, letterSpacing: -2 }}>Flipside</div>
        </div>
        <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 600, color: FG, lineHeight: 1.2, letterSpacing: -0.5 }}>
          See who's on the flip side<br />before you flip.
        </div>
      </div>
      <div style={{ width: 600, opacity: right, translate: `${(1 - right) * 20}px 0px`, borderLeft: "1px solid #2a333d", paddingLeft: 36 }}>
        {FACTS.map(([k, v]) => (
          <div key={k} style={{ display: "flex", fontFamily: MONO, fontSize: 18, lineHeight: 2, fontVariantNumeric: "tabular-nums" }}>
            <span style={{ width: 100, color: DIM, flexShrink: 0 }}>{k}</span><span style={{ color: FG }}>{v}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Chapter: React.FC<{ text: string }> = ({ text }) => (
  <AbsoluteFill style={{ padding: "18px 0 0 28px" }}>
    <div style={{ fontFamily: SANS, fontSize: 14, fontWeight: 600, letterSpacing: 1.5, color: DIM, textTransform: "uppercase" }}>
      <span style={{ color: ACCENT }}>●</span> {text}
    </div>
  </AbsoluteFill>
);

const STEPS: [string, string, number][] = [
  ["Agent", "asks for a flag change", 30],
  ["preview.sh", "who flips, via a scratch clone", 75],
  ["Pull request", "table in the body", 150],
  ["Human merge", "the approval", 225],
  ["apply.sh", "refuses on drift · revertable", 300],
];
const HowItWorks: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 60 }}>
      <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 800, color: FG, letterSpacing: -1, marginBottom: 50 }}>
        A flag change becomes a reviewed pull request
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {STEPS.map(([t, sub, at], i) => {
          const s = enter(f, at, 12);
          const lit = f >= at;
          return (
            <React.Fragment key={t}>
              {i > 0 && <div style={{ width: 34, height: 2, background: lit ? ACCENT : "#2a333d", opacity: 0.4 + 0.6 * s }} />}
              <div style={{
                width: 190, padding: "18px 14px", borderRadius: 14, textAlign: "center",
                background: lit ? "rgba(61,220,151,0.08)" : "rgba(255,255,255,0.03)",
                border: `1.5px solid ${lit ? ACCENT : "#2a333d"}`, opacity: 0.35 + 0.65 * s, translate: `0px ${(1 - s) * 16}px`,
              }}>
                <div style={{ fontFamily: i === 1 || i === 4 ? MONO : SANS, fontSize: 21, fontWeight: 700, color: FG }}>{t}</div>
                <div style={{ fontFamily: SANS, fontSize: 16, color: DIM, marginTop: 6 }}>{sub}</div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// The real body of PR #5 (gh pr view 5), merged by Anurag7010.
const ROWS = [
  ["alice", "plan=pro,country=IN", "OFF", "ON"], ["bob", "plan=free,country=US", "OFF", "OFF"],
  ["chen", "plan=pro,country=SG", "OFF", "ON"], ["dana", "plan=free,country=DE", "OFF", "OFF"],
  ["emeka", "plan=team,country=NG", "OFF", "OFF"], ["fatima", "plan=free,country=AE", "OFF", "OFF"],
  ["gus", "plan=pro,country=BR", "OFF", "ON"], ["hana", "plan=team,country=JP", "OFF", "OFF"],
  ["ivan", "plan=free,country=PL", "OFF", "OFF"], ["jo", "plan=free,country=GB", "OFF", "OFF"],
];
const PRTable: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = enter(f, 0, 15);
  const hl = interpolate(f, [110, 120], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 50 }}>
      <div style={{
        width: 900, background: "#0d1117", border: "1px solid #30363d", borderRadius: 12, overflow: "hidden",
        opacity: card, translate: `0px ${(1 - card) * 24}px`, boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
      }}>
        <div style={{ padding: "14px 22px", borderBottom: "1px solid #30363d", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ fontFamily: SANS, fontSize: 13, fontWeight: 700, color: "#fff", background: "#8957e5", borderRadius: 999, padding: "4px 12px" }}>Merged</div>
          <div style={{ fontFamily: SANS, fontSize: 18, fontWeight: 600, color: FG }}>flipside: new-checkout → segment:pro-users=on (Development)</div>
          <div style={{ fontFamily: SANS, fontSize: 15, color: DIM, marginLeft: "auto" }}>PR #5</div>
        </div>
        <div style={{ padding: "16px 22px" }}>
          {ROWS.map(([id, tr, b, a], i) => {
            const flips = b !== a;
            const flipT = interpolate(f, [95 + (i % 3) * 3, 105 + (i % 3) * 3], [0, 1], { ...clamp, easing: easeMove });
            return (
              <div key={id} style={{
                fontFamily: MONO, fontSize: 19, lineHeight: 1.55, display: "flex",
                color: flips || hl < 0.5 ? FG : DIM, fontVariantNumeric: "tabular-nums",
                background: flips ? `rgba(61,220,151,${0.16 * hl})` : "transparent", borderRadius: 6, padding: "0 8px",
              }}>
                <span style={{ width: 110 }}>{id}</span><span style={{ width: 300 }}>{tr}</span>
                <span style={{ width: 140 }}>{b}→{flips ? <span style={{ display: "inline-block", color: flipT > 0.5 ? ACCENT : FG, translate: `0px ${flipT < 0.5 ? -8 * flipT * 2 : 8 * (1 - flipT) * 2}px` }}>{flipT > 0.5 ? a : "OFF"}</span> : a}</span>
                <span style={{ color: ACCENT, opacity: flips ? hl : 0 }}>● flips</span>
              </div>
            );
          })}
          <div style={{ fontFamily: MONO, fontSize: 19, color: ACCENT, marginTop: 12, padding: "0 8px", opacity: hl }}>
            3 of 10 users flip (users are SIMULATED)
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const VO_FRAMES = [329, 415, 706, 188, 442, 106, 463, 92, 534]; // ElevenLabs durations × 30

export const Demo: React.FC = () => {
  const scenes: React.ReactNode[] = [
    <Hook />,
    <HowItWorks />,
    <>
      <Footage src="t1.mp4" rate={1.62} title="claude code · flipside preview" />
      <Callout at={400} label="WHO FLIPS · PR BODY" lines={["3 of 10 users flip", "flipping users: plan=pro (all 3)"]} />
      <Callout at={640} top={250} label="FLAGSMITH, AFTER PREVIEW" lines={["enabled=false segment_overrides=0"]} color={DIM} />
    </>,
    <PRTable />,
    <>
      <Footage src="t2.mp4" rate={1.4} title="apply.sh · after merge" />
      <Callout at={30} label="PR #5" lines={["MERGED by Anurag7010"]} />
      <Callout at={300} top={190} label="APPLY" lines={["no drift (hash 291a6901e2c0)", "verified: 10/10 users match the PR table"]} />
    </>,
    <Screenshot src="d2-override.png" dur={LEN[5]} />,
    <>
      <Series>
        <Series.Sequence durationInFrames={90}><Screenshot src="d3-edit.png" dur={90} /></Series.Sequence>
        <Series.Sequence durationInFrames={LEN[6] - 90}><Footage src="t3.mp4" rate={2.0} title="apply.sh · after a dashboard edit" /></Series.Sequence>
      </Series>
      <Callout at={150} color={RED} label="APPLY REFUSED · EXIT 3" lines={['DRIFT: default.value was "Hand Edit",', 'now "Quick fix from the dashboard". Refusing.']} />
      <Stamp at={175} text="REFUSED" color={RED} until={340} />
      <Callout at={360} top={250} label="REVERT" lines={["reverted: new-checkout in Development", "matches the pre-apply snapshot"]} />
    </>,
    <Screenshot src="d5-reverted.png" dur={LEN[7]} />,
    <Outro />,
  ];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Backdrop />
      <Series>
        {scenes.map((node, i) => (
          <Series.Sequence key={i} durationInFrames={LEN[i]}>
            <FadeWrap len={LEN[i]}>{node}</FadeWrap>
            <Sequence from={VO_DELAY}><Audio src={staticFile(`vo/${AUDIO[i]}.mp3`)} /></Sequence>
            <Caption text={VO[i]} voFrames={VO_FRAMES[i]} />
            {CHAPTER[i] && <Chapter text={CHAPTER[i]} />}
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};

const FadeWrap: React.FC<{ len: number; children: React.ReactNode }> = ({ len, children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, 5, len - 4, len], [0, 1, 1, 0], clamp) }}>{children}</AbsoluteFill>;
};
