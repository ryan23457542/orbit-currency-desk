# ORBIT Adaptive Character Rendering Architecture

**Status:** Architecture decision / implementation plan. No production renderer is selected until the proof-of-concept gates below pass.
**Scope:** Existing 2.5D raster-WebP presentation, new 2D rigged characters, experimental 3D characters, device capability selection, settings, offline behavior, and validation.
**Product constraint:** ORBIT is a lightweight, offline-first utility PWA for a broad range of Android phones, not a game or a heavyweight super app.

## 1. Decision

ORBIT will retain both character modes:

- **2D Rigged Character:** the universal, low-resource mode and safe fallback.
- **3D Character:** an optional enhanced mode, available only when the device passes runtime capability and performance checks.

The default setting is **Auto**. Users may explicitly choose 2D. A 3D choice is shown only when the current device passes the 3D eligibility gate. If 3D becomes unstable, the app falls back to 2D without affecting calculator state or user data.

This is progressive enhancement, not two independent character products.

## 2. Existing implementation audit

The current repository has three distinct layers that must not be confused:

1. **Static role overview:** four small square WebP illustrations under `assets/mascots/`. These remain unchanged and static.
2. **Current full-body 2.5D presentation:** four transparent WebP images under `assets/characters/{Orbi,Milo,Tiko,Nora}/`, resolved by the registered character profiles and animated with CSS perspective/transform and floating effects. This is a lightweight illustration treatment, not a skeletal rig and not real-time 3D.
3. **Experimental 3D workflow:** the Orbi multi-view Hunyuan3D-2mv notebook in PR #96. It generates a draft shape-only GLB in a user-launched cloud GPU runtime; it has not yet been run or accepted as a production model.

The existing interaction specification in `docs/CHARACTER_INTERACTION_SYSTEM.md` contains an earlier art-direction statement that disallowed real-time 3D. This architecture decision supersedes that restriction: 3D is now permitted as an optional device-qualified mode, while the lightweight 2D presentation remains mandatory.

Do not delete or replace current character assets during this transition. Preserve the four square cards exactly.

## 3. Runtime architecture

Keep the character system isolated from calculator logic.

```text
Character UI / interaction state
          |
Character mode controller
          |
          +-- Auto capability policy
          |       |
          |       +-- 2D rigged renderer (universal)
          |       +-- 3D renderer (eligible devices only)
          |
          +-- 2.5D WebP static fallback
          |
Localized dialogue + explicit UI events
```

The character renderer receives only presentation state such as role, expression, animation state, and localized message key. It must never own, mutate, delay, or intercept calculator inputs, results, rates, history, or navigation.

## 4. Settings behavior

Add a Character Display setting with these choices:

- **Auto (recommended):** choose the best mode that passes the device and runtime checks. Prefer 2D when evidence is uncertain.
- **2D Rigged:** always use the 2D rigged renderer. If rig assets fail to load, use the current static 2.5D WebP presentation.
- **3D:** show this option only when the device passes the eligibility check. If the runtime later fails, explain briefly and fall back to 2D. Do not repeatedly prompt.

Persist the selected preference locally. Do not require sign-in or send device characteristics to a server. The user must be able to change the setting at any time.

## 5. Device eligibility and fallback

Do not classify devices by model name or RAM alone. Android devices with the same marketed model can differ by browser, OS, GPU driver, thermal state, memory pressure, and WebGL support.

Use layered checks:

1. Feature detection: WebGL 2 availability, required extensions, texture limits, and successful renderer/context creation.
2. Conservative resource hints: `navigator.deviceMemory` and `navigator.hardwareConcurrency` only where available. Treat missing values as unknown, not as high capability.
3. A short local rendering smoke test using the actual optimized ORBIT character scene and target render size.
4. Runtime monitoring: frame-time stability, context loss, repeated long frames, and memory/load failures.
5. Re-check after returning from background where practical; do not run continuous benchmark loops.

Do not use a synthetic benchmark score as the only eligibility gate. Do not assume that a device supports WebGL 2 simply because its browser reports a recent version.

Initial conservative policy:
- If WebGL 2 or required features are unavailable: 2D.
- If the smoke test is inconclusive or fails: 2D.
- If 3D causes sustained jank, context loss, or resource failure: switch to 2D.
- Re-evaluate only at startup, explicit mode change, or a meaningful renderer failure—not continuously.

Thresholds for frame time, memory, model size, and startup latency must be established from tests on representative low-, mid-, and high-end physical phones before implementation. Do not invent a universal RAM threshold.

## 6. 2D rigged pipeline

Candidate authoring/runtime tools:

### Primary evaluation: Rigby2D
- Open-source editor with MIT or Apache-2.0 licensing reported by its project.
- Supports layered PSD/SVG input, bones, weighted meshes, IK, constraints, lip-sync, and a JavaScript runtime.
- Has runtimes including JavaScript, Phaser, and PixiJS.
- It is promising for a Web/PWA proof of concept, but its public-beta maturity and current runtime API must be checked before production adoption.

### Independent comparison: OpenBone
- Open-source editor, format, and runtimes; project reports MIT licensing.
- Web player options include Canvas 2D, WebGL, WebAssembly, PixiJS, Phaser, Three.js, and CanvasKit.
- Evaluate as a second candidate for runtime size, low-end Android behavior, import/export fidelity, and maintainability.

### Not assumed to be open source
- Spine 2D and Live2D Cubism are not to be treated as fully open-source authoring pipelines. They may be useful commercial comparisons, but are not default choices under the current open-source-first requirement.
- Rive's runtime is open source under MIT, but its authoring editor/workflow is not fully open source. Do not label the complete pipeline open source.

### Asset preparation
- Start from approved original character art and preserve identity, proportions, colors, facial details, and signature marks.
- Separate head, torso, upper/lower arms, hands, upper/lower legs, feet, eyes, eyelids, brows, and mouth only where the original artwork supports those boundaries.
- Reconstruct occluded artwork manually and review masks; do not accept AI-generated replacement details as final artwork.
- Create one approved neutral pose and a small set of purposeful states: idle still, blink, listen, speak, wave/point, nod, and help/success expression.
- Keep animation optional and respect reduced-motion settings.

The current transparent WebP full-body assets remain a fallback during rig creation and review.

## 7. 3D pipeline

### Authoring
- Use Blender for mesh cleanup, retopology where needed, UV/material setup, skeleton rigging, animation, and GLB export.
- Use the existing Orbi multi-view Hunyuan3D-2mv workflow only as an experimental geometry-generation aid. Its output is a draft and must pass founder visual review before any production use.
- Review the license of each model checkpoint and any generated or bundled asset separately. The Hunyuan3D model uses Tencent's community license; verify commercial-use and redistribution terms before relying on it.

### Web runtime
- Evaluate Three.js with glTF/GLB as the initial Web/PWA renderer candidate.
- glTF is the preferred runtime delivery format; use optimized geometry, compressed textures only when supported by a tested fallback, and a small number of materials.
- Avoid heavy real-time lights, large shadow maps, post-processing, physics, and unnecessary scene objects.
- Render only while visible and when animation is active. Pause when hidden or off-screen.
- Use a fixed, modest pixel ratio and cap render resolution on lower-capability devices.
- Handle WebGL context loss and dispose GPU resources when the 3D renderer is replaced or the app screen is left.

Three.js is a candidate, not a commitment. Compare actual bundle size, startup time, memory, and frame pacing against the same character rendered in 2D.

## 8. Shared character behavior

Both modes must use the same role and state model:

- Welcome
- Calculator Guide
- Success
- Help

The same localized dialogue catalogue, screen hand-offs, dismiss/reopen behavior, and explicit UI triggers must work in both modes. Character mode must not change what a message says or when calculator results are produced.

Use one shared behavior controller and separate render adapters. Do not duplicate business rules inside the 2D and 3D implementations.

## 9. Offline and performance requirements

- Core app calculations remain fully independent of character rendering.
- Keep the 2D renderer and current static WebP fallback local and available offline.
- Do not preload all character modes or all four full-resolution characters on first launch.
- Load only the active role's required assets; cache them locally after successful load.
- A missing 3D asset, failed WebGL initialization, or offline first launch must never block app startup.
- Avoid remote runtime dependencies and external model downloads at runtime.
- Set explicit dimensions to prevent layout shift.
- Respect `prefers-reduced-motion`; provide a low-distraction option that hides decorative animation while keeping essential help text.

## 10. Proof-of-concept plan

### POC A — 2D rig
1. Use Orbi only.
2. Prepare a reviewed layered source; do not alter the approved character identity.
3. Build the same small animation set in Rigby2D and, if needed, OpenBone.
4. Export to the JavaScript/Web runtime.
5. Measure compressed asset size, runtime bundle size, load time, memory, frame pacing, and offline behavior.
6. Review the result at small UI size and on physical low-end Android hardware.

### POC B — 3D
1. Continue the isolated Orbi multi-view pilot.
2. Review the generated GLB against all approved reference views.
3. If the mesh passes visual review, clean and rig it in Blender.
4. Export an optimized GLB and render it in a minimal Three.js test page.
5. Measure the same performance criteria as the 2D POC on the same devices.
6. Do not integrate until the 3D eligibility gate and fallback are proven.

### Comparison gate
Use identical device conditions and character actions. Compare:
- first-load bytes and time to first visible character;
- steady-state frame-time distribution, not only average FPS;
- memory and thermal behavior over a realistic short session;
- offline startup and cached asset availability;
- visual identity fidelity and animation quality;
- accessibility and reduced-motion behavior;
- recovery from renderer failure.

Select the default Auto behavior from measured results. The 2D rig remains the universal fallback even if 3D performs well on flagship devices.

## 11. Acceptance criteria

- The four static square role illustrations remain unchanged.
- All four character identities remain faithful to approved references.
- 2D Rigged works without WebGL and remains available offline.
- 3D is offered only after successful capability and performance checks.
- A 3D failure switches to 2D without losing the current screen, input, or result.
- Auto, 2D, and eligible 3D preferences persist locally.
- Character animation never blocks or slows calculation completion.
- Reduced motion and low-distraction settings are respected.
- Myanmar, English, and Hindi text remains readable and is not baked into character images.
- Physical-device tests cover representative low-, mid-, and high-end Android phones.

## 12. Open-source and license review

Before adoption, record for each tool/runtime:
- repository and exact version/commit;
- license of editor, runtime, file format, plugins, and bundled dependencies;
- commercial use and redistribution obligations;
- maintenance activity, release cadence, issue response, and security posture;
- export compatibility and long-term ability to migrate assets.

Do not assume an open-source editor implies every plugin, model checkpoint, sample asset, or runtime dependency is under the same license.

## 13. Explicit non-goals

- No game-engine conversion of the ORBIT PWA.
- No mandatory 3D, cloud rendering, or runtime AI model downloads.
- No production app integration before POCs pass.
- No Android APK/native build or production deployment as part of this architecture research.
- No changes to calculator logic or the four static role cards.

## 14. 2D authoring-tool research snapshot (2027-01-01)

This is a time-stamped candidate comparison, not a tool selection or endorsement. Re-check exact releases, export formats, licenses, runtime dependencies, and browser behavior before a POC is committed.

### Rigby2D
- Project: https://github.com/jaisurya-dev-art/rigby2d
- Official site currently presents version 0.6 as a public beta and a roadmap toward 1.0 in Q1 2027.
- The project advertises a JavaScript/WebGL runtime and official Phaser and PixiJS runtimes, with MIT or Apache-2.0 licensing for the software.
- Its current maturity and the 1.0 file-format/API freeze are material risks for a long-lived production asset pipeline. Pin the exact editor/runtime release and test whether exports remain readable across updates.
- The browser editor is useful for a low-friction authoring trial, but browser editor availability does not prove that its exported runtime meets ORBIT's no-WebGL fallback requirement.

### OpenBone
- Project: https://github.com/UXCentury/open-bone
- Official site currently lists version 0.6.3 and MIT licensing for the editor, file format, runtimes, and MCP server.
- The Web player lists WebGL, Canvas 2D, WebAssembly, PixiJS, Phaser, Three.js, and CanvasKit paths. The Canvas 2D route is particularly relevant to ORBIT's broad Android/browser support, but must be measured with the actual character asset and intended motion.
- It also lists an Android/JVM runtime. That is not a reason to add a native dependency to the current PWA; treat it only as a future platform option.
- Its editor, format, runtime, and export workflow still require a small real-art pilot before adoption.

### Decision rule

Do not select a tool from feature lists or marketing demos. Use the same reviewed Orbi layer package in each candidate and compare:
1. Whether source layers can be imported without changing canvas registration, alpha edges, colors, or detail fidelity.
2. Whether a simple blink, head turn, and small arm movement can be authored without inventing unsupported hidden artwork.
3. Whether export can run in the browser with a Canvas 2D path and no mandatory WebGL context.
4. Runtime and asset bytes, first-visible latency, memory, frame pacing, and offline behavior on representative Android browsers.
5. License clarity, format stability, reproducible export, and ability to migrate away from the tool.

If neither candidate passes, keep the current static WebP presentation and evaluate a simpler hand-authored sprite/transform approach rather than forcing a skeletal runtime into the PWA.
