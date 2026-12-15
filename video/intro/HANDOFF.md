# Intro film: where it stands (2026-12-14)

The film plays before the site loads. It is a cutout rig in Remotion at 1080×1080 and 30 fps, 15.7 s long. The voice is Voice Studio's "Omid" profile. There are real CC0 sound effects and no music.

**Status:** finished draft at `video/out/intro/intro.mp4`, with picture and sound. It is not yet wired into the site and not committed.

## How it is built
- **Layers.** `intro/cut.py` cuts the character into layers. Run it with the LivePortrait venv python. It writes `video/public/intro/` (gitignored): body, head, nose, coat, body_interior and rig.json.
- **Voice.** `tools/intro-voice.py` generates the takes, and the non-verbal ones are in `out/intro/vo-takes/nv/`. `tools/intro-vo-trim.py` holds the picks, the lead-in CUT and the GAIN for the sigh. The chant is the two spoken "Down with Hunger!" takes f_s2 and f_s9. Sung and stepped-pitch chant takes (out/intro/vo-takes/chant*/) were tried on 2026-12-15 and rejected by the user: the pronunciation was off and the voice wasn't right. Both write `video/public/intro/vo/*.wav`, using the Voice Studio venv python.
- **Timing.** Line times are in `src/intro/cues.json`. The sigh time is in `src/intro/nv.json`. The chant runs twice (f1, f2), pumping on DOWN and HUN. Viseme keys are in `src/intro/lipsync.ts`.
- **Acting.** All acting is in `src/intro/script.ts` as `poseAt(t)`, a pure function of time. `Intro.tsx` only draws it.
- **Rendering.**
  - Picture: `npx remotion render video/src/index.ts Intro <out.mp4> --public-dir=video/public --muted --concurrency=6 --crf=14`, run from the repo root.
  - Sound: real-sound mix.py with root `video` and design `audio/intro/sounddesign.json`, which includes `audio/intro/vo.json` and `audio/intro/sfx.json`. Cues are in `out/intro/cues.json`; outputs go to `out/intro/audio` and `out/intro/qa`. Master: −16 LUFS.
  - Mux: `node ~/.claude/skills/real-sound/scripts/mux.mjs --video <picture> --audio video/out/intro/audio/soundtrack.wav --out video/out/intro/intro.mp4`.
- **Sound cues.** If you move a beat, re-measure the velocity peaks and contact frames and edit `out/intro/cues.json`. Each sound sits on the measured peak or contact.

## Checks done
- **Lip sync.** The mouth opening correlates with the voice loudness at r 0.63–0.82 per line, and the mouth leads the sound by 1 frame.
- **Frames.** The 5 fps review sheets show no detached or cut-off limbs and no seams.
- **Sound QA.** No clicks; all 11 cues land within a frame; nothing is masked; −16.0 LUFS; true peak −2.3 dBTP.

## Open
- No one has listened to the takes yet: there is no speech recognition, so they were picked from spectrograms and earshot scores.
- The sigh is an addition to the script. The laugh was removed on 2026-12-15 at the user's request (it sounded fake); the film now ends on the hero loop's open grin, silent, about 0.9 s after the second chant.
- Ask the user before wiring the film into the site or pushing. A push to main deploys.
