# ORBIT 2D Rigging Tool Evaluation

**Status:** Evaluation plan only. No authoring tool has been selected for production.
**Pilot character:** Orbi only.
**Product constraints:** preserve the approved character artwork; keep the PWA lightweight, offline-first and usable on low-end Android devices.

## Current candidates (checked 30 December 2026)

| Candidate | Current evidence | ORBIT relevance | Risk / question |
|---|---|---|---|
| Rigby2D | Open-source editor and runtimes under MIT or Apache-2.0; browser editor; JavaScript runtime and PixiJS/Phaser integrations. Current public release is 0.6. Its roadmap lists 1.0 stable for Q1 2027. | Promising web workflow, browser-based authoring, multiple runtimes and documented frame-by-frame runtime conformance. | Still public beta before 1.0. Verify the exact JavaScript/WebGL runtime bundle, Android browser behavior, import fidelity and export stability before adoption. |
| OpenBone | Editor, file format and runtimes are MIT licensed; current site lists version 0.6.2. Browser editor and web player; integrations include CanvasKit, PixiJS, Phaser and Three.js. | Promising web-native pipeline and permissive license across editor/runtime. | Also early 0.x. Verify runtime size, asset loading/offline behavior, Android performance, file-format stability and production maintainability. |

Official references:
- Rigby2D: https://rigby2d.com/
- Rigby2D license/source: https://github.com/jaisurya-dev-art/rigby2d
- Rigby2D runtime guide: https://rigby2d.com/docs/runtime-spec.html
- OpenBone: https://openbone.io/
- OpenBone introduction: https://openbone.io/getting-started/introduction/
- OpenBone source: https://github.com/UXCentury/open-bone

This is a time-stamped desktop research snapshot, not a substitute for reviewing the exact release tag, dependency tree and licenses at the time of adoption.

## Decision: compare both with the same Orbi pilot

Do not select a winner from feature lists. Build the same small proof-of-concept in each candidate after a reviewed layered Orbi source is ready.

### Required source-art gate

The current runtime WebP is a flattened character image. It is not sufficient for high-quality bone rigging by itself.

Before rigging:
1. Obtain a genuinely transparent, visually reviewed Orbi base image.
2. Separate only parts supported by the original artwork: torso, head, upper/lower arms, hands, upper/lower legs, feet, eyes/eyelids and mouth.
3. Reconstruct hidden overlap regions beneath joints so bending does not expose holes.
4. Keep facial features, proportions, color, line weight and silhouette faithful to the original.
5. Review each layer against the original at full size. AI segmentation may propose masks but must not redraw or invent missing artwork.

Do not start Milo, Nora or Tiko until Orbi's complete pipeline is accepted.

### Minimum animation test

Use the same approved layered source to build:
- idle breathing / subtle body motion;
- natural blink;
- listening pose and small nod;
- short speaking mouth shapes;
- one restrained wave or pointing gesture.

Keep animation optional and respect reduced-motion preferences. Localized English, Myanmar and Hindi dialogue must remain normal app text, never baked into the artwork.

### Measurable comparison

Run both candidates in the same minimal ORBIT PWA test page and on the same physical Android devices.

Record:
- editor setup time and manual repair effort;
- exported asset bytes and runtime bundle bytes;
- first visible frame and cold-start time;
- steady-state frame-time distribution and jank;
- memory use and thermal behavior during a short session;
- offline reload after caching;
- visual fidelity at the actual small assistant size;
- recovery when the character asset/runtime fails;
- license, maintenance activity, issue response and migration/export options.

No universal RAM/FPS cutoff is assumed. Establish thresholds from representative low-, mid- and high-end Android testing.

## Runtime integration guardrails

- Character renderer is presentation-only; it cannot own calculator state or delay results.
- Use one shared behavior controller and localized dialogue catalogue for both renderers.
- 2D rig remains the universal fallback; no WebGL dependency for the fallback.
- Load only the active character and required animation data; avoid loading all four characters at first launch.
- Keep assets local/cacheable and usable offline after first successful load.
- Respect reduced motion and provide a static fallback.
- Do not introduce a game engine or remote runtime dependency into the PWA.

## Acceptance gate

A candidate advances only when Orbi passes visual review, the same animation works reliably on representative Android devices, offline behavior is proven, and the runtime/license review is complete. Until then, retain the current static/2.5D presentation as fallback and do not change production character assets.
