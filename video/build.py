"""Assemble the demo video from real recordings. Run: uv run --with pillow python video/build.py
Voice: macOS `say`. Captions: Pillow PNGs burned in with ffmpeg overlay (this ffmpeg has no subtitles filter).
Also writes video/out/captions.srt."""
import json, subprocess, textwrap
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent / "out"
W, H, FPS, VOICE, RATE = 1280, 720, 30, "Samantha", "180"
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"
BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"

SEGMENTS = [
    ("card:intro", [
        "Self-hosted Flagsmith is free, but change requests and audit logs are paid features.",
        "So a coding agent with your key can flip production, with no review.",
        "Flipside is an agent skill that turns every flag change into a pull request, and shows exactly who flips.",
    ]),
    ("t1.mp4", [
        "We ask Claude Code to turn on new-checkout for pro users.",
        "Following the skill, it runs the preview.",
        "Flagsmith evaluates ten simulated users now, and again in a throwaway clone of the environment with the change applied.",
        "Three of ten flip. That table becomes the pull request body.",
        "Nothing in Flagsmith has changed yet.",
    ]),
    ("t2.mp4", [
        "A teammate reviews and merges the pull request. The merge is the approval.",
        "Only now does apply run. It confirms the merge, checks the flag has not drifted, applies the change, and re-checks all ten users against the table.",
    ]),
    ("d2-override.png", ["In the Flagsmith dashboard, the pro-users override is now on."]),
    ("d3-edit.png", ["Now someone edits a different flag by hand, after its pull request was approved."]),
    ("t3.mp4", [
        "When that approved change is applied, Flipside sees the drift, names the field, and refuses.",
        "And the earlier change is undone with one command, back to the exact snapshot.",
    ]),
    ("d5-reverted.png", ["The dashboard agrees."]),
    ("card:outro", [
        "Every step uses the Flagsmith CLI against self-hosted Flagsmith. There is no LLM inside the scripts.",
        "A headless Claude Code run opened a pull request on its own, with about two thousand output tokens.",
        "Flipside is entered in tracks four, three and two.",
    ]),
]

CARDS = {
    "intro": ("Flipside", "See who's on the flip side before you flip.",
              ["Self-hosted (OSS) Flagsmith: no change requests, no audit log",
               "Flipside: flag change → pull request → human merge → apply",
               "Refuses on drift · one-command revert"]),
    "outro": ("Flipside", "Agent Skill + Flagsmith CLI v2 + self-hosted Flagsmith",
              ["Headless propose run (claude -p): 9 turns, 2,052 output tokens,",
               "37,315 non-cached input tokens (from the run's usage JSON)",
               "Tracks: T4 (primary) · T3 · T2",
               "github.com/Anurag7010/flipside · sample users are SIMULATED"]),
}


def run(*a):
    subprocess.run(a, check=True, capture_output=True)


def dur(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)],
                                check=True, capture_output=True, text=True).stdout)


def card(name, path):
    title, sub, lines = CARDS[name]
    im = Image.new("RGB", (W, H), (30, 30, 46))
    d = ImageDraw.Draw(im)
    d.text((90, 110), title, font=ImageFont.truetype(BOLD, 84), fill=(203, 166, 247))
    d.text((90, 220), sub, font=ImageFont.truetype(FONT, 36), fill=(205, 214, 244))
    for i, line in enumerate(lines):
        d.text((90, 330 + i * 52), line, font=ImageFont.truetype(FONT, 30), fill=(166, 173, 200))
    im.save(path)


def caption(text, path):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, 28)
    lines = textwrap.wrap(text, 78)
    h = 20 + 36 * len(lines)
    d.rectangle([0, H - h - 10, W, H], fill=(0, 0, 0, 200))
    for i, line in enumerate(lines):
        tw = d.textlength(line, font=f)
        d.text(((W - tw) / 2, H - h + i * 36), line, font=f, fill=(255, 255, 255))
    im.save(path)


def ts(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


srt, clock, parts = [], 0.0, []
for k, (src, sentences) in enumerate(SEGMENTS):
    # voice: one file per sentence, so captions match the voice exactly
    cues, t, wavs = [], 0.3, []
    for j, s in enumerate(sentences):
        a = OUT / f"vo{k}_{j}.aiff"
        run("say", "-v", VOICE, "-r", RATE, "-o", str(a), s)
        d = dur(a)
        cues.append((t, t + d, s, a))
        t += d + 0.35
    vo_len = t + 0.4

    if src.startswith("card:"):
        img = OUT / f"card-{src[5:]}.png"
        card(src[5:], img)
        vin, vlen = ["-loop", "1", "-i", str(img)], 0
    elif src.endswith(".png"):
        vin, vlen = ["-loop", "1", "-i", str(OUT / src)], 0
    else:
        vin, vlen = ["-i", str(OUT / src)], dur(OUT / src)
    D = max(vlen, vo_len)

    caps = []
    for j, (a, b, s, _) in enumerate(cues):
        p = OUT / f"cap{k}_{j}.png"
        caption(s, p)
        caps.append(p)
        srt.append(f"{len(srt) + 1}\n{ts(clock + a)} --> {ts(clock + b)}\n{s}\n")

    # audio: sentences placed at their cue times
    ain = sum([["-i", str(c[3])] for c in cues], [])
    na = len(cues)
    afil = "".join(f"[{i + 1}:a]adelay={int(c[0] * 1000)}:all=1[a{i}];" for i, c in enumerate(cues))
    afil += "".join(f"[a{i}]" for i in range(na)) + f"amix=inputs={na}:normalize=0,apad[aout]"

    # video: scale/pad to 1280x720, hold last frame, overlay captions in their windows
    base = 1 + na
    vfil = f"[0:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,fps={FPS},tpad=stop_mode=clone:stop_duration={D},format=yuv420p[v0];"
    for j, (a, b, _, _) in enumerate(cues):
        vfil += f"[v{j}][{base + j}:v]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[v{j + 1}];"
    vfil = vfil.rstrip(";")
    cin = sum([["-i", str(p)] for p in caps], [])
    seg = OUT / f"seg{k}.mp4"
    run("ffmpeg", "-y", "-v", "error", *vin, *ain, *cin,
        "-filter_complex", afil + ";" + vfil, "-map", f"[v{na}]", "-map", "[aout]",
        "-t", f"{D:.2f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-ar", "44100", "-ac", "2", str(seg))
    parts.append(seg)
    clock += D
    print(f"seg{k} {src:18} {D:6.1f}s  total {clock:6.1f}s")

(OUT / "captions.srt").write_text("\n".join(srt))
(OUT / "concat.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
run("ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(OUT / "concat.txt"), "-c", "copy",
    str(OUT / "flipside-demo.mp4"))
print("wrote", OUT / "flipside-demo.mp4", f"{dur(OUT / 'flipside-demo.mp4'):.1f}s")
