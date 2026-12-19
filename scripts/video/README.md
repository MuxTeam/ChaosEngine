# Record the Codegeist walkthrough

**Synthetic demonstration (local mode). Live Jira functionality is UNVERIFIED.** This recorder runs the local React app through Vite’s E2E mock bridge and the existing simulation engine. It rejects a missing mock alias and blocks non-local browser requests. Never point the recorder at Jira or supply credentials.

## Local prerequisites

Use Node 24, the repository’s locked dependencies (`npm.cmd ci` on a clean checkout), Chrome and a full FFmpeg build with libass, libx264, AAC and loudnorm. Playwright’s recording binary alone cannot assemble the MP4. On Windows, the recorder uses an installed English System.Speech voice. No network voice service, music or third-party graphics are used.

- Chrome is the default. To use Playwright Chromium, provision it with `npx.cmd playwright install chromium` and set `$env:VIDEO_BROWSER='chromium'`.
- Put FFmpeg on PATH, set `$env:FFMPEG` to its full executable path, or place it at `$env:LOCALAPPDATA\ChaosEngineTools\ffmpeg.exe`. One Windows alternative is a user-local wheel outside the checkout. Use a fresh destination for this optional install.

```powershell
python -m pip install --only-binary=:all: --no-deps --target "$env:LOCALAPPDATA\ChaosEngineVideoTools" imageio-ffmpeg==0.6.0
$env:FFMPEG = (Get-ChildItem "$env:LOCALAPPDATA\ChaosEngineVideoTools\imageio_ffmpeg\binaries" -Filter *.exe | Select-Object -First 1).FullName
```

## Run from the repository root

```powershell
node scripts/video/render.mjs preview
node scripts/video/render.mjs
```

Preview rehearses the actions quickly and saves framing samples. The full run takes 4:31 of real-time capture plus assembly and verification. Leave loopback port 4187 free. Keep the machine awake. The recorder checks the golden outcome and expects 24 mock bridge calls. It does not load the production bundle.

**Output** — `dist/demo/Chaos-Engine.mp4`, 1280 × 720, 25 fps, H.264, 4:30. The existing Git ignore rule covers the entire output directory. Reruns replace the generated take and output. Save an approved version elsewhere before rerunning. Do not commit videos, speech, downloaded reports or screenshots.

The [nine-scene script](../../docs/submission/DEMO_SCRIPT.md) is the source for speech and captions. Keep its timestamp headings, curly quotation marks and narration labels. Coordinate any timing changes with the actions in `capture.mjs`. The editable recording reference is `dist/demo/work/narration.txt`. The same folder contains `captions.srt`, the raw Playwright take, audio intermediates and sample frames.

- `node scripts/video/render.mjs assemble` regenerates narration and captions, assembles from the existing take and verifies. Use it for speech or subtitle adjustments without re-recording.
- `node scripts/video/render.mjs verify` checks the MP4 and extracts samples. Review the first frame’s badge text, all sampled captions, action timing and speech before upload. Verification compares the disclosure glyphs on all 6,750 frames against the first frame, checks each cue’s midpoint for visible text and vertical clipping, and measures audio level when present. Pixel checks do not verify spelling or spoken pronunciation.
- With no English voice, on non-Windows hosts or with `$env:CAPTIONS_ONLY='1'`, the render uses burned-in captions without audio. Remove that variable to restore local speech. If script execution is restricted, use captions only or a permitted environment.
- For a later human voiceover, use the timed text and SRT to record a 270-second track. Replace the audio in a separate local edit while preserving the captions and disclosure. Review sync before publishing.

## Future live footage

No live capture is enabled. Only after separate authorization and verified acceptance, replace part of the 0:20–0:45 setup section in a separate edit with sanitized footage of the verified build. Keep the same duration, identify exactly what was verified and preserve the synthetic label on every remaining mock frame. Revise the corresponding narration and subtitles. The all-frame badge verifier applies to this fully synthetic edition. Review the edited segments and their boundaries separately before publishing.
