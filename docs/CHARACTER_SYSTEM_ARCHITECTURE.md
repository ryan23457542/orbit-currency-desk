# ORBIT Character System Architecture

**Status:** Architecture baseline for the living-character work. The current browser companion remains a lightweight presentation layer; this document defines the safe modular direction for subsequent implementation.

## 1. Design decision

Treat Orbi, Milo, Nora, and Tiko as four independent character domains that share a small runtime contract. A character is not merely an image or a skin. Each character may eventually own:

- identity and approved artwork references;
- visual rig and animation clips;
- behavior rules and interaction preferences;
- emotional/presentation state definitions;
- dialogue and localization references;
- accessibility and motion settings;
- tests and visual acceptance fixtures.

Shared infrastructure must not own character personality. It should only coordinate lifecycle, scheduling, rendering adapters, accessibility, and safe interaction with the app.

## 2. Proposed source layout

```text
src/
  characters/
    core/
      character-contract.js
      character-state-machine.js
      behavior-scheduler.js
      motion-policy.js
      character-registry.js
      character-module-registry.js
    shared/
      animation-player.js
      asset-loader.js
      interaction-events.js
    orbi/
      profile.js
      behavior.js
      emotional-states.js
      animation-map.js
      dialogue.js
      tests/
    milo/
      profile.js
      behavior.js
      emotional-states.js
      animation-map.js
      dialogue.js
      tests/
    tiko/
      profile.js
      behavior.js
      emotional-states.js
      animation-map.js
      dialogue.js
      tests/
    nora/
      profile.js
      behavior.js
      emotional-states.js
      animation-map.js
      dialogue.js
      tests/
  adapters/
    browser/
    android/
assets/
  characters/
    Orbi/
    Milo/
    Tiko/
    Nora/
```

This is the target boundary, not a request to create empty files or duplicate current code. Existing artwork folders remain the source of truth for approved art. Source profiles refer to those assets; they do not copy or regenerate them.

## 3. Character contract

Every character should implement the same small contract, while its own behavior remains private to its folder:

- stable ID and display identity;
- approved asset references and visual bounds;
- supported presentation states;
- allowed transitions and interruption rules;
- behavior policy and cooldowns;
- animation identifiers with safe static fallbacks;
- dialogue keys, not hard-coded localized strings;
- reduced-motion and low-performance fallbacks.

The character registry rebuilds incoming definitions through the shared character contract and owns fresh, frozen profile snapshots, including copied presentation-state arrays; later changes to caller-owned profile objects cannot mutate registered definitions. A separate optional-module registry provides isolated slots for behavior, emotionalStates, animationMap, and dialogue. Modules are registered by character ID and type, and duplicate or cross-character registration is rejected. Data modules are copied into deeply immutable snapshots, so later changes to the caller's source object cannot mutate registered configuration. Data snapshots accept plain objects and arrays with enumerable string-keyed data properties only; circular references, function-valued properties, accessors (including non-enumerable accessors), symbol keys, non-enumerable properties, and class instances are rejected. A top-level function module remains executable application code and is kept separate from immutable data modules.

The current implementation includes the profile contract, immutable character registry, optional-module registry, and browser screen adapter. The browser screen adapter is the single source of truth for screen-to-character identity; runtime reactions, resets, and rendering must resolve the active screen through its registered profile rather than maintain parallel role maps. Character-specific behavior/emotional/dialogue modules are intentionally not prefilled: add a real module only when its design is approved and needed.

## 4. Separate the kinds of state

Do not collapse these concepts into one vague `mood` property:

1. **App context** — which tool/screen is active and whether a calculation is in progress or complete.
2. **Interaction state** — idle, listening, responding, being dragged, dismissed.
3. **Character emotional/presentation state** — a deliberately authored fictional expression such as calm, curious, pleased, or concerned.
4. **Animation state** — the actual clip/pose currently rendered.

The app context can request a response, but it must not directly invent or overwrite a character's personality. Character behavior decides whether and how to respond under its own authored rules.

These are fictional expressive states, not claims that the software or character has real consciousness, needs, suffering, or emotional dependence on the user. Never imply that the user must return, care for, feed, comfort, or avoid disappointing a character.

## 5. Independence and isolation rules

- A change under `src/characters/orbi/` must not alter Milo, Tiko, or Nora unless an explicitly reviewed shared-contract change is required.
- Each character gets its own behavior tests and visual fixtures.
- Shared core changes require contract tests for all four characters.
- No shared mutable global state for per-character behavior.
- Character configuration is immutable after registration; runtime state is per instance.
- Character asset paths must remain inside that character's approved asset directory.
- Unknown states and missing animation assets must fall back safely to the character's approved static artwork.
- Keep current visual scale, silhouette, transparent bounds, and intentional rim-lighting intact.

## 6. Behavior and emotional-state design principles

Character differences must be researched and authored deliberately, not guessed from names, colors, or artwork alone. Do not assign personality traits, psychological diagnoses, cultural stereotypes, or emotional backstories until there is a defensible character brief and founder review.

When authored, each behavior profile should specify:
- what the character does in a given app context;
- what it deliberately does not do;
- entry conditions, exit conditions, cooldowns, and priority;
- whether the behavior is interruptible;
- reduced-motion and low-resource alternatives;
- how it avoids distracting from results or pressuring users.

The character may express warmth and personality, but the app must never frame decorative behavior as actual machine emotion or create emotional obligation.

## 7. Platform separation

The character core should produce semantic intents and state transitions, not manipulate DOM nodes or Android views directly.

- Browser adapter: CSS/2D rendering, pointer/touch input, page visibility, browser accessibility.
- Future Android adapter: native rendering and launcher/widget lifecycle, subject to a separate Android implementation and device tests.

Do not assume CSS animations or browser APIs can run inside an Android home-screen widget. Native widget behavior must be validated on Android hardware when that platform stage begins.

## 8. Migration sequence

1. Preserve the current static-at-rest, one-shot browser motion contract without changing approved artwork or calculator behavior.
2. Introduce the character contract, immutable registry, optional-module registry, and browser adapter with isolation tests before moving more runtime ownership.
3. Keep the browser screen adapter as the single screen-to-character routing source. Runtime rendering and companion reactions must consume the resolved immutable profile's identity, speaker, and approved asset path; result presentation must resolve Nora through the same registry. Do not add parallel role-to-name or role-to-asset maps.
4. Create one isolated character behavior implementation at a time, beginning with Orbi as the pilot; do not invent personality content to fill files.
5. Add a rigged 2D animation pipeline only after testing a single character's asset fidelity, visual scale, export size, offline support, and low-end device performance.
6. Port the semantic contract to Android only when the native app stage is authorized.

Every migration step must preserve the current app behavior and remain reversible. Avoid a large rewrite or moving all four characters in one unverified change.

## 9. Acceptance and tests

- Contract/schema validation for all four character definitions.
- Registry uniqueness and immutability tests.
- Deep immutability and input-isolation tests for registered data modules.
- Rejection tests for circular, function-valued, accessor, non-enumerable, symbol-keyed, and non-plain module data.
- Cross-character isolation tests.
- State-transition and interruption tests.
- Unknown-state and missing-asset fallback tests.
- Reduced-motion and background lifecycle tests.
- Character-specific behavior tests with no cross-character leakage.
- Visual regression checks for scale, silhouette, and rim lighting.
- Existing calculator, navigation, accessibility, and mission-integrity tests remain unchanged and mandatory.

A test pass proves implementation behavior, not that a personality feels authentic or that users emotionally perceive a character as alive. Those require careful, voluntary human review.

## 10. Non-negotiable product boundary

ORBIT characters should make the experience warmer and easier to understand, never more demanding. They must not delay a result, obscure information, shame users, manufacture urgency, encourage dependency, or simulate emotional vulnerability to increase engagement.

**Build for people. Make everyday life easier. We don't build dependency. We build understanding.**
