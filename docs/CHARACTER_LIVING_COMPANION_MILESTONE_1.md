# ORBIT Character Companion — Motion Milestone 1

**Status:** Browser-preview implementation. The active companion stays still at rest; a one-time entrance and brief, explicit interaction reactions are supported. This milestone does not claim native Android widget support or full-body skeletal animation.

## Purpose

Add a restrained sense of character presence without turning the utility into a game, competing with calculations, or changing approved artwork. The companion should welcome and help without interruption, pressure, or emotional dependency.

## Existing baseline and constraints

- Preserve the four approved transparent WebP identities: Orbi, Milo, Nora, and Tiko.
- Preserve proportions, silhouettes, original colors, and intentional colored rim-light edges.
- Keep the four-character Home gallery static.
- Keep calculation, navigation, dialogue, placement, drag, dismissal, and reopening behavior intact.
- Do not add external animation runtimes, remote assets, audio, tracking, or new dependencies.
- The WebP files are flattened artwork. CSS may transform the whole figure; it cannot provide independent blinking, eye direction, mouth movement, limb articulation, or skeletal posing.

## Motion contract

| State | Motion | Intent |
|---|---|---|
| Rest / idle | Still image; no looping animation or bobbing | Quiet presence without competing for attention |
| Entrance | One brief entrance transition | Make initial placement legible |
| Listening | One short, gentle attentive lift | Acknowledge an explicit focus interaction |
| Thinking | One brief directional reaction, only if explicitly invoked | A restrained presentation cue, not a claim of cognition |
| Explaining | One brief reaction, only if explicitly invoked | Keep guidance calm and finite |
| User typing | No companion motion or dialogue updates | Protect concentration and input control |
| Result | Companion steps aside; no celebration over the result | Protect the calculation and worked explanation |

All interaction reactions must be finite one-shot animations. No character animation may loop while the user is idle, reading, thinking, or entering values. Results must remain immediate and independent of character behavior.

The result path closes the dialogue and re-runs collision detection. The companion remains visible only if a safe position exists outside the completed result, worked formula, inputs, and navigation. Otherwise it is hidden.

## Accessibility and performance

- `prefers-reduced-motion: reduce` disables companion animation and transition effects.
- Use CSS transforms on the existing image; no canvas, WebGL, timer, or animation package.
- Do not generate screen-reader announcements for decorative motion.
- Keep results, inputs, and controls independent of animation.
- Physical-device battery, thermal, touch, and visual comfort still require later review.

## What automated checks can prove

Browser tests can verify that resting state is still, explicit reaction states are one-shot, reduced-motion disables animation, and existing responsive/interaction behavior remains intact.

They cannot prove that users find the character emotionally comfortable, culturally appropriate, memorable, or helpful; nor can they prove real-device performance or Android widget behavior.

## Next staged work

1. Keep the current static-at-rest and one-shot interaction contract stable.
2. Review the mobile preview and physical-device behavior before changing artwork or adding motion states.
3. Evaluate a layered 2D rig using one character (Orbi) first; verify source fidelity, licensing, scale, export size, offline support, and low-end Android performance.
4. Extend facial/body movement only after approved rig evidence and founder review.
5. Design native Android character behavior separately when the native app stage is authorized.

**Acceptance rule:** character presence may make the experience warmer, but must never block a task, misrepresent software capabilities, alter a calculation, or make the user feel watched, obligated, or responsible for the character.
