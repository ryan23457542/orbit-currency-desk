# ORBIT Character Interaction & Entertainment Design

**Status:** Design specification plus browser-preview implementation. The contextual assistant uses the approved full-body transparent WebP character artwork with a frameless floating presentation, screen-aware hand-offs, and reduced-motion support. The four original square role cards remain unchanged and static. The active floating companion stays still at rest; only a one-time entrance and brief, explicit interaction reactions use CSS motion. Reduced-motion preferences disable these effects.  
**Scope:** Existing four character roles, their placement, contextual dialogue, lightweight entertainment, accessibility, and behavioral guardrails.  
**Languages:** English, Myanmar, Hindi.  
**Implementation note:** The repository now includes the four founder-selected transparent WebP mascot assets (Welcome, Calculator Guide, Success, Help). Their original designs are retained. The four square role cards remain a static overview, while the interactive contextual assistant and the separate floating virtual companion are independent UI elements.

## 1. Product direction

ORBIT combines dependable everyday utility with a small amount of character-led delight. The characters should make the app feel welcoming and memorable while helping people understand what to do. Entertainment is a supporting layer, never a reason to delay a calculation or make the interface harder to use.

**Experience principle:** Useful first, understandable second, delightful along the way.

The characters are fictional interface guides, not people, therapists, financial advisers, or observers of activity outside the app. They must not claim to miss, love, need, wait for, or monitor the user.

## 2. The four roles

| Role | Primary job | Emotional tone | Best moments |
|---|---|---|---|
| Welcome | Reduce first-use uncertainty | Warm, calm, inviting | First launch, language selection, first Home visit |
| Calculator Guide | Make the next action and calculation understandable | Clear, patient, practical | First visit to a calculator, unfamiliar field or unit |
| Success | Confirm a completed task and explain what worked | Quietly positive, specific | First valid result after an incomplete state |
| Help | Make errors recoverable without blame | Calm, reassuring, direct | Missing or invalid input, empty history, unavailable reference |

Keep the same character identity, silhouette, palette, and personality across all three languages. Only the dialogue changes.

## 3. Placement and behavior by screen

### First launch / language selection — Welcome

- Show one character greeting and the three language choices.
- The character's line should explain that the user can choose a preferred language.
- After a language is selected, transition directly into Home; do not keep the Welcome character blocking the task.
- Do not show the same onboarding greeting on every app launch.

Example:
- EN: “Welcome to ORBIT. Choose the language you’re most comfortable using.”
- MY: “ORBIT မှ ကြိုဆိုပါတယ်။ ကိုယ်အဆင်ပြေဆုံး ဘာသာစကားကို ရွေးပါ။”
- HI: “ORBIT में आपका स्वागत है। अपनी पसंद की भाषा चुनें।”

### Home — Welcome, with a quiet Guide entry point

- Welcome may greet the user once after first setup.
- Show the four characters together in a compact “Meet your helpers” area, but do not make all four speak at once.
- A character card can be tapped to reveal one short line about its role. This is optional exploration, not a required onboarding step.
- On later visits, keep Home focused on the tools. Avoid repeated greetings that slow down returning users.

Example:
- EN: “What would you like to calculate?”
- MY: “ဒီနေ့ ဘာကိုတွက်ကြည့်မလဲ။”
- HI: “आज आप क्या गणना करना चाहेंगे?”

### Currency Converter — Calculator Guide, Success, Help

Guide appears when the user first opens the screen or explicitly asks for help:
- EN: “Enter the amount first. The result updates automatically.”
- MY: “ပထမအကွက်မှာ ငွေပမာဏထည့်ပါ။ ရလဒ်ကို အလိုအလျောက်တွက်ပေးပါမယ်။”
- HI: “पहले राशि दर्ज करें। परिणाम अपने आप दिखाई देगा।”

A second optional explanation can clarify rate direction:
- EN: “The rate shows how much the target currency equals 1 unit of the source currency.”
- MY: “ပေါက်ဈေးက မူလငွေ ၁ ယူနစ်အတွက် အခြားငွေ ဘယ်လောက်ရမလဲဆိုတာ ပြတာပါ။”
- HI: “यह दर बताती है कि मूल मुद्रा की 1 इकाई के बदले कितनी दूसरी मुद्रा मिलेगी।”

Success appears only when a complete, valid calculation becomes available:
- EN: “Calculated. This result uses the rate you entered.”
- MY: “တွက်ချက်ပြီးပါပြီ။ သင်ထည့်ထားတဲ့ ပေါက်ဈေးနဲ့ တွက်ထားတာပါ။”
- HI: “गणना पूरी हुई। यह परिणाम आपके दर्ज किए गए रेट पर आधारित है।”

Help appears for missing/invalid values, preferably after the user leaves the field or tries to calculate:
- EN: “Enter a rate greater than zero to calculate.”
- MY: “တွက်ချက်ဖို့ သုညထက်များတဲ့ ပေါက်ဈေးကို ထည့်ပါ။”
- HI: “गणना के लिए शून्य से अधिक दर दर्ज करें।”

### Weight Calculator — Guide, Success, Help

Guide must make the selected-unit rule unmistakable:
- EN: “Choose a unit, then enter the price and quantity using that same unit. ORBIT does not convert between units.”
- MY: “အလေးချိန်အမျိုးအစားကို ရွေးပြီး အဲဒီယူနစ်တစ်မျိုးတည်းနဲ့ ရောင်းဈေးနဲ့ အလေးချိန်ကို ထည့်ပါ။ ယူနစ်အချင်းချင်း ပြောင်းတွက်တာ မလုပ်ပါ။”
- HI: “एक इकाई चुनें और उसी इकाई में कीमत व मात्रा दर्ज करें। ORBIT इकाइयों को आपस में परिवर्तित नहीं करता।”

Success explains the actual formula:
- EN: “Done. Total = price per selected unit × quantity.”
- MY: “တွက်ပြီးပါပြီ။ စုစုပေါင်း = ရွေးထားတဲ့ယူနစ် ၁ ခုရဲ့ဈေး × အရေအတွက်။”
- HI: “हो गया। कुल = चुनी गई इकाई की कीमत × मात्रा।”

Help should identify the missing item specifically:
- EN: “Add the selling price to continue.” / “Add the measured quantity to continue.” / “Add this calculator’s INR–MMK rate to show both totals.”
- MY: “ဆက်တွက်ဖို့ ရောင်းဈေးထည့်ပါ။” / “ချိန်ထားတဲ့ အလေးချိန်ကို ထည့်ပါ။” / “ငွေနှစ်မျိုးလုံးရဲ့ စုစုပေါင်းကိုကြည့်ဖို့ ဒီတွက်စက်ရဲ့ INR–MMK ပေါက်ဈေးကို ထည့်ပါ။”
- HI: “आगे बढ़ने के लिए बिक्री मूल्य दर्ज करें।” / “मापी गई मात्रा दर्ज करें।” / “दोनों मुद्राओं का कुल देखने के लिए इस कैलकुलेटर की INR–MMK दर दर्ज करें।”

### Buy / Sell & Profit / Loss — Guide, Success, Help

Guide:
- EN: “Enter the buy price, sell price, and quantity. The estimate does not include fees or taxes.”
- MY: “ဝယ်ဈေး၊ ရောင်းဈေးနဲ့ အရေအတွက်ကို ထည့်ပါ။ ဝန်ဆောင်ခနဲ့ အခွန်တွေ မပါသေးပါ။”
- HI: “खरीद मूल्य, बिक्री मूल्य और मात्रा दर्ज करें। इस अनुमान में शुल्क और कर शामिल नहीं हैं।”

Success must describe the result as an estimate and preserve the fee/tax caveat:
- EN: “Your estimated result is ready. Check the amount and percentage before making a decision.”
- MY: “ခန့်မှန်းရလဒ် ရပါပြီ။ ဆုံးဖြတ်ချက်မချခင် ပမာဏနဲ့ ရာခိုင်နှုန်းကို စစ်ဆေးပါ။”
- HI: “आपका अनुमान तैयार है। निर्णय लेने से पहले राशि और प्रतिशत जाँच लें।”

Help:
- EN: “Buy and sell prices must both be greater than zero.”
- MY: “ဝယ်ဈေးနဲ့ ရောင်းဈေး နှစ်ခုလုံးကို သုညထက်များတဲ့ တန်ဖိုးနဲ့ ထည့်ပါ။”
- HI: “खरीद और बिक्री—दोनों मूल्य शून्य से अधिक होने चाहिए।”

### History — Help only when useful

- Empty state: explain that no rates have been saved and show the relevant save action.
- Do not place a mascot beside every history row.
- Before clearing history, rely on the existing confirmation dialog rather than character persuasion.

### Market references — Help

- Explain that displayed sources are references and may differ from actual counter, bank, or P2P prices.
- If a source is unavailable, say so plainly. Never let Success imply that a reference is verified or guaranteed.
- Keep the source disclaimer visible without requiring a character interaction.

### Settings — Help on request

- Explain language, local storage, and offline behavior only when the user opens the relevant explanation.
- Do not show a character by default on every settings visit.

## 4. Timing and state rules

Use explicit UI states rather than inferred emotions or user profiling.

1. **First visit to a screen:** show one brief Guide tip. Remember dismissal locally; provide a visible way to reopen help.
2. **User is entering values:** keep the character quiet. Never animate or change dialogue on every keystroke.
3. **Valid result appears:** show Success once when the calculation transitions from incomplete to complete. Do not repeatedly celebrate each numeric edit.
4. **Recoverable error:** show Help after blur or a clear attempt to proceed, not as a stream of warnings while typing.
5. **User dismisses a message:** hide it without penalty and do not immediately show it again.
6. **Language changes:** update the current character message to the selected language without changing calculator values.
7. **Offline mode:** all character dialogue and illustrations remain available locally.

No character should cover an input, result, keyboard, navigation, or system accessibility control.

## 5. Entertainment layer: small, optional, purposeful

### A. Character reactions

Use a small set of static expressions or a brief one-shot motion. Never loop character motion while the user is idle or reading:
- Welcome: gentle wave on first setup.
- Guide: point toward the relevant input or unit selector.
- Success: small nod or short sparkle beside—not over—the result.
- Help: attentive expression; no alarm face or red flashing.

No looping idle animation or bobbing. The companion remains still while the user reads, thinks, or enters information. Use only brief, purposeful one-shot reactions to explicit interaction, never surprise audio, flashing, confetti covering results, or motion that delays a calculation. Respect reduced-motion settings.

### B. “Why this result?” mini-explanation

A user may tap a small character prompt to reveal a short worked explanation:
- Currency: amount × entered rate, or amount ÷ entered rate for the reversed pair.
- Weight: price per selected unit × quantity; no unit conversion.
- P/L: (sell price − buy price) × quantity; before fees and taxes.

This is educational entertainment because the character helps reveal the logic behind a real task. It remains optional and dismissible.

### C. Tiny practice, only after the task

Offer a one-step, optional example only when it is relevant and the user has a completed result:
- “Try one example” / “Not now”.
- No points, streaks, leaderboards, countdowns, penalties, or public scores.
- Practice must never gate the calculator or alter the user's saved rates.
- Keep practice short and let the user exit immediately.

### D. Character gallery

The Home “Meet your helpers” area can open a small character gallery. Each role has:
- The original selected illustration.
- A short role description.
- One sample line.
- A “Close” action.

This provides entertainment without turning the calculator screens into a cartoon-heavy interface.

## 6. Accessibility and visual constraints

- Original art must have meaningful alternative text when it communicates role or action; decorative art should use empty alt text.
- Keep dialogue as real selectable text, not text baked into an image.
- Maintain readable contrast and a minimum 44 × 44 CSS-pixel practical touch target.
- Support keyboard focus, screen readers, text enlargement, narrow screens, and reduced motion.
- Keep character art outside numeric result text and input hit areas.
- Provide a low-distraction setting that hides decorative character art while preserving all help text.
- Do not rely on facial expression, color, or animation alone to communicate success or error.

## 7. What must not be added

- No guilt-based lines such as “You haven't visited me.”
- No false intimacy such as “I missed you” or “I was waiting for you.”
- No claims that the character knows the user's feelings, location, income, or personal circumstances.
- No forced lessons, notifications, daily check-ins, streaks, or engagement loops.
- No exaggerated praise for routine actions.
- No claims that ORBIT's characters provide psychological care or financial advice.

## 8. Validation plan

Before release, test with people who use English, Myanmar, and Hindi interfaces, including people with different ages, literacy levels, and device familiarity.

Observe:
- Can users still complete the calculation without reading character dialogue?
- Does the Guide reduce input/unit/rate-direction errors?
- Can users explain what the result means and how it was calculated?
- Can users dismiss or reopen character help without confusion?
- Does the character art compete with the task at 320 CSS pixels and 200% text enlargement?
- Do users describe the tone as respectful rather than childish or intrusive?

Do not use session length, repeated visits, character taps, or animation views as evidence of psychological benefit.

## 9. Proposed implementation sequence

1. Preserve the current four roles and map all screen states to one role at a time.
2. Add the localized dialogue catalogue and a reusable, accessible character-message component.
3. Connect Guide/Success/Help to explicit calculator state transitions; keep the result and calculations independent.
4. Add the Home character gallery using the original artwork supplied by the founder.
5. Add the optional “Why this result?” explanation.
6. Validate screenshots and physical devices in all three languages before release.

**Review gate:** Do not substitute or redesign the founder-selected character artwork. The four original transparent WebP illustrations are now integrated and precached. Remaining visual review must verify their appearance, crop, and readability on physical devices in all three supported languages.


## 10. Character team, hand-offs, and temporary coverage

The four mascots form one coordinated support team. Their jobs are stable, but the character speaking at a particular moment may change. A character can introduce another specialist, explain that the specialist is occupied, and temporarily deliver the essential help without pretending to be that specialist.

### Team identity and hand-off rules

- **Welcome Mascot:** the host. Introduces the app, welcomes the user, and can make a friendly hand-off to any teammate.
- **Calculator Guide:** the calculation specialist. Owns explanations of fields, units, rates, formulas, and result interpretation.
- **Success Mascot:** the progress reporter. Confirms a completed task and can relay a short Guide explanation when the Guide is unavailable.
- **Help Mascot:** the recovery specialist. Explains missing information, errors, unavailable features, and safe next steps. Can relay a Guide explanation when needed, but must not make up technical details.

A hand-off is a short social cue, not a story scene. Use at most two short sentences before the actual instruction. The instruction must remain visible and understandable if the user skips the character introduction.

### Example: Guide is temporarily unavailable

- EN: “Calculator Guide is helping elsewhere right now. I’m Welcome, and I’ll show you the steps.”
- MY: “Calculator Guide က အခု တခြားနေရာမှာ ကူညီပေးနေပါတယ်။ ကျွန်တော်က Welcome ပါ။ သူ့အစား ဒီအဆင့်တွေကို ရှင်းပြပေးမယ်နော်။”
- HI: “Calculator Guide अभी कहीं और मदद कर रहा है। मैं Welcome हूँ। मैं आपको ये चरण समझा देता हूँ।”

Then show the exact instruction:
- MY: “အလေးချိန်အမျိုးအစားကို အရင်ရွေးပါ။ ပြီးရင် ရောင်းဈေးနဲ့ အလေးချိန်ကို အဲဒီယူနစ်တစ်မျိုးတည်းနဲ့ ထည့်ပါ။”

The proxy must not claim “I am Calculator Guide”. It explicitly says it is Welcome, helping on the Guide's behalf.

### Example: Help takes over an explanation

- EN: “The Guide is busy with another calculation. I’m Help. I can still explain what this message means.”
- MY: “Guide က အခု တခြားတွက်ချက်မှုတစ်ခုမှာ ကူညီနေပါတယ်။ ကျွန်တော်က Help ပါ။ ဒီစာသားက ဘာကိုဆိုလိုတာလဲ ရှင်းပြပေးနိုင်ပါတယ်။”
- HI: “Guide अभी दूसरी गणना में मदद कर रहा है। मैं Help हूँ। मैं इस संदेश का अर्थ समझा सकता हूँ।”

### Example: Success relays a next step

- EN: “Calculator Guide asked me to pass this along: your result uses the rate you entered.”
- MY: “Calculator Guide က ဒီအချက်လေး ပြောပေးဖို့ မှာထားပါတယ်။ ရလဒ်က သင်ထည့်ထားတဲ့ ပေါက်ဈေးကို အသုံးပြုပြီး တွက်ထားတာပါ။”
- HI: “Calculator Guide ने यह बताने को कहा है: आपका परिणाम आपके दर्ज किए गए रेट से निकाला गया है।”

“Busy” is a lightweight fictional interaction cue, not a claim of real background work or a queue. The interface selects a suitable speaker from the current UI state and configured character availability. Never delay or block help while waiting for a character.

### Hand-off template

1. **Identity:** “I’m [current character].”
2. **Context:** “[specialist] is helping elsewhere / I’m passing along [specialist]'s tip.”
3. **Useful help:** one clear instruction, explanation, or next step.
4. **Control:** optional “Show more” / “Close”; never force the user through dialogue.

Do not repeat the introduction on every field or calculation. Show it once per screen visit or when the user explicitly requests help. If dismissed, keep it dismissed for that visit.

## 11. Contextual character selection matrix

| App situation | Primary speaker | Optional proxy | What the character should do |
|---|---|---|---|
| First launch / language selection | Welcome | None | Welcome and explain language choice |
| Home, first visit | Welcome | None | Invite the user to choose a tool |
| Home, returning visit | None by default | Welcome on request | Keep the workspace quiet |
| Converter first visit | Calculator Guide | Welcome or Help | Explain amount field and rate direction |
| Converter invalid/missing input | Help | Welcome | Identify exact missing field and recovery |
| Converter valid result transition | Success | Calculator Guide | Confirm result and entered-rate basis |
| Weight unit selection | Calculator Guide | Welcome | Explain same-unit pricing and no conversion |
| Weight missing price / quantity / FX | Help | Success | Explain only the missing value |
| Weight valid result transition | Success | Calculator Guide | State price-per-selected-unit × quantity |
| P/L first visit | Calculator Guide | Welcome | Explain buy, sell, quantity, and estimate caveat |
| P/L invalid input | Help | Welcome | Identify which value needs correction |
| P/L valid result transition | Success | Calculator Guide | Explain estimate, excluding fees/taxes |
| History empty | Help | Welcome | Explain how to save a rate |
| History clear confirmation | No mascot | None | Keep confirmation neutral and unpressured |
| Market source unavailable | Help | None | State source is unavailable; no invented data |
| Settings explanation | Help | Welcome | Explain the requested setting only |
| Offline state | Help on request | Any role as proxy | Explain core tools still work offline; identify online-only items accurately |

Select one speaker per message. Never display multiple competing character speech bubbles at once.

## 12. Sample micro-interactions across ORBIT

### First visit to the converter

Welcome (one time):
- MY: “ငွေလဲတွက်စက်ကို စသုံးကြည့်ရအောင်။”
- EN: “Let’s try the currency converter.”
- HI: “आइए मुद्रा परिवर्तक का उपयोग करें।”

Guide:
- MY: “တွက်ချင်တဲ့ ငွေပမာဏကို ပထမအကွက်မှာ ထည့်ပါ။”
- EN: “Enter the amount you want to convert in the first field.”
- HI: “जिस राशि को बदलना है, उसे पहले खाने में दर्ज करें।”

After valid values, Success appears once:
- MY: “ရလဒ်ရပါပြီ။ ဒီတွက်ချက်မှုက သင်သတ်မှတ်ထားတဲ့ ပေါက်ဈေးအတိုင်းပါ။”
- EN: “Your result is ready. It uses the rate you selected.”
- HI: “परिणाम तैयार है। यह आपके चुने हुए रेट पर आधारित है।”

### User selects gram (g) in Weight Calculator

Guide:
- MY: “အခု ဂရမ်နဲ့တွက်မှာပါ။ ရောင်းဈေးနဲ့ အလေးချိန်ကို ဂရမ်ယူနစ်တူတူနဲ့ ထည့်ပါ။”
- EN: “You’ve selected grams. Enter both the unit price and quantity in grams.”
- HI: “आपने ग्राम चुना है। कीमत और मात्रा, दोनों ग्राम में दर्ज करें।”

If a proxy speaks:
- MY: “Calculator Guide က အခု တခြားသူကို ကူညီနေပါတယ်။ ကျွန်တော်က Welcome ပါ။ ဂရမ်နဲ့တွက်မယ်ဆိုရင် ဈေးနဲ့အလေးချိန် နှစ်ခုလုံးကို ဂရမ်နဲ့ပဲ ထည့်ရပါမယ်။”
- EN: “Calculator Guide is helping elsewhere. I’m Welcome. For a gram calculation, enter both price and quantity in grams.”
- HI: “Calculator Guide अभी किसी और की मदद कर रहा है। मैं Welcome हूँ। ग्राम की गणना के लिए कीमत और मात्रा, दोनों ग्राम में दर्ज करें।”

### Invalid rate

Help:
- MY: “ဒီပေါက်ဈေးကို အသုံးပြုလို့မရသေးပါဘူး။ သုညထက်များတဲ့ ဂဏန်းတစ်ခု ထည့်ကြည့်ပါ။”
- EN: “This rate can’t be used yet. Try entering a number greater than zero.”
- HI: “यह दर अभी उपयोग नहीं की जा सकती। शून्य से अधिक संख्या दर्ज करें।”

Avoid blaming language such as “You entered it wrong.”

### Empty History

Help:
- MY: “သိမ်းထားတဲ့ ပေါက်ဈေး မရှိသေးပါဘူး။ နောက်မှပြန်ကြည့်ချင်တဲ့ ပေါက်ဈေးကို Save လုပ်ထားနိုင်ပါတယ်။”
- EN: “There are no saved rates yet. Save a rate if you want to find it here later.”
- HI: “अभी कोई दर सेव नहीं है। बाद में देखने के लिए किसी दर को सेव करें।”

### User asks what the result means

Guide or a clearly identified proxy:
- MY: “ဒီရလဒ်က သင်ထည့်ထားတဲ့ ငွေပမာဏနဲ့ ပေါက်ဈေးကို အသုံးပြုပြီး တွက်ထားတာပါ။ ပေါက်ဈေးပြောင်းရင် ရလဒ်လည်း ပြောင်းပါမယ်။”
- EN: “This result is calculated from your amount and the rate you entered. If the rate changes, the result changes too.”
- HI: “यह परिणाम आपकी राशि और दर्ज की गई दर से निकला है। दर बदलने पर परिणाम भी बदल जाएगा।”

## 13. Psychology-informed interaction rationale

- **Cognitive load:** one speaker, one main instruction, one next action. Avoid simultaneous speech bubbles and long explanations.
- **Scaffolding:** give the smallest useful hint first; reveal a worked explanation only when requested or when an unfamiliar step is encountered.
- **Autonomy:** make help dismissible, optional, and reopenable. Never force a tutorial before tool use.
- **Competence:** explain why a value is needed and what the result means, not merely which button to press.
- **Error recovery:** describe the issue and a practical correction without blame, shame, or alarming animation.
- **Social warmth without deception:** use introductions and hand-offs as playful fiction, while making the speaking character's identity clear. Never claim real-world feelings, memory, attention, or off-screen activity.
- **Predictability:** keep role/personality consistent so users learn whom to ask for which help.
- **Progressive disclosure:** keep routine screens quiet; show richer explanations only when useful.

These are design hypotheses to validate with task observation, not claims that mascots alone improve mental health, learning, or retention.

## 14. Technical behavior model

Keep character presentation independent from calculator logic. The calculator remains the source of truth; the character layer only observes explicit UI events and presents localized help.

Suggested message data shape:

```js
{
  role: "guide",
  speaker: "welcome",
  messageKey: "weight.sameUnit.proxy",
  screen: "weight",
  trigger: "firstVisit",
  dismissible: true
}
```

- `role` identifies whose responsibility the message represents.
- `speaker` identifies which mascot is visibly speaking. They can differ during an explicit hand-off.
- `messageKey` resolves through the English/Myanmar/Hindi localization dictionary.
- `screen` and `trigger` tie the message to an actual interface state.
- `dismissible` controls whether the user can close the message.

Suggested event boundaries:
- `screen:firstVisit`
- `help:requested`
- `input:validationFailed` (after blur or explicit attempt, not every keystroke)
- `calculation:becameValid` (only incomplete → valid transition)
- `feature:unavailable`
- `history:empty`

Do not infer character availability from timers, network state, or background tasks. “Busy” is only a narrative hand-off. Do not send user-entered amounts, rates, history, or financial inputs to an external service for character dialogue. The character system should work offline and should not modify calculator values, saved rates, or history.

### Current browser-preview implementation\n\n- Added a reusable contextual character dock that presents one speaker and one localized message at a time.\n- Added screen-based speaker selection for Home, Currency Converter, Weight, Buy/Sell, History, Market references, and Settings.\n- Added an explicit proxy example: Help identifies itself while covering a Calculator Guide explanation on the Buy/Sell screen.\n- Added dismiss and reopen controls; the helper stays dismissed until the user reopens it or changes to a screen not yet visited in the current session.\n- Added English, Myanmar, and Hindi dialogue for the first implementation. Language changes refresh the active message.\n- Added one-time Success reactions when Currency, Weight, or Buy/Sell first produces a valid result in the active screen. Routine edits do not repeatedly celebrate.\n- Added a separate floating virtual companion with its own trigger and help card. It follows the active screen's character role and artwork without replacing the contextual dock or the four static role cards.\n- Added restrained CSS 2.5D presentation, reduced-motion behavior, and responsive placement checks for the floating companion.\n- Corrected the Weight browser test to check the MMK total when the quote currency is MMK.\n\n**Not yet complete:** The full character gallery and optional “Why this result?” mini-explanation remain planned. The browser preview verifies structural behavior and asset loading; physical-device visual review is still required.\n\nKeep all calculations and existing input behavior unchanged. Verify original artwork appearance, companion placement, and interactions on physical phones before release.


## 15. Visual art direction: lightweight 2.5D floating mascots

**Founder direction:** The mascots should look softly 3D and appear to float, but must not be implemented as full 3D models or a real-time 3D scene. Preserve the original four character designs and recognizable details exactly: Welcome's mint astronaut-like body and heart mark; Calculator Guide's blue square body, calculator panel and star accent; Success's mint-and-white hamster with coin motif; Help's teal rounded blob and expressive face.

### Rendering approach

- Use optimized, pre-rendered transparent PNG or WebP character illustrations with soft 3D-like shading, gentle highlights, rounded volume, subtle ambient shadow, and a small contact/hover shadow.
- Do not ship GLB/GLTF models, meshes, skeletal rigs, WebGL/Three.js scenes, real-time lights, or a 3D rendering runtime.
- Prefer WebP with PNG fallback only when transparency or browser support requires it. Keep each mascot as a separate asset so the UI can show the relevant character without loading a large sprite atlas.
- Provide a small set of pre-rendered expressions/poses only if they materially improve communication. Do not create dozens of variants.
- Crop and frame the existing character art consistently; do not stretch, recolor, reshape, or redesign the founder-selected characters.
- Keep all dialogue as real localized UI text, never baked into the image.

### Floating illusion

The active-screen assistant implementation uses a restrained CSS composition:
- a soft, low-opacity shadow below the character;
- subtle highlights and layered shading baked into the illustration;
- CSS perspective and a slight 3D transform for the active assistant only;
- no looping idle cycle, breathing loop, bobbing, or repeated sway;
- brief one-shot reactions only after explicit interaction, with no motion while the user is typing;
- remove motion when reduced motion is requested.

The character must not move in a way that distracts from reading, obscure an input, or imply that the app is tracking the user's gaze or activity.

### Performance and responsive rules

- Set explicit width/height or aspect ratio to prevent layout shift.
- Lazy-load character art below the fold; prioritize only first-viewport Welcome art.
- Use responsive image sizes and appropriately compressed assets. Avoid loading a large full-resolution source on small screens.
- Target a small compressed payload per character asset (ideally about 50–120 KB for common UI sizes, with visual quality checked before enforcing a hard limit).
- Do not preload all four mascots on first launch. Load the active character when needed; cache locally for offline use after first successful load.
- Keep a static still image as the default and fallback. Animation must never be required for comprehension.
- Test memory, scroll smoothness, and image decode behavior on lower-end Android phones as well as desktop browsers.

### Visual acceptance criteria

The result should feel soft, friendly, dimensional, and lightly weightless—not like a flat emoji, but also not like a heavy 3D game. The original character silhouette, face, color identity, and signature props remain recognizable. The illustration should look good at small sizes and should not dominate the calculator.

The founder-provided concept direction is a 2.5D illustration with soft volume and floating presentation. It is a visual reference only; production assets must be optimized individually and preserve the original character designs.


## 16. Active-screen assistant placement implementation

- The assistant dock is moved into the currently active screen container, rather than remaining in one fixed global position above every screen. This keeps the character close to the task it is explaining while preserving normal document flow.
- Screen transitions select a restrained entrance direction: converter/weight from the left, trade/market from the right, history/settings from above, and Home/success with a soft fade-and-rise.
- The avatar uses CSS perspective, a small Z translation, a soft drop shadow, and a low-opacity static contact shadow. No WebGL, canvas, external animation library, or full 3D model is used.
- The four square character overview cards remain a separate static section and are not modified by the assistant placement behavior.
- Reduced-motion preference disables all assistant/avatar motion and shadow animation.
- Browser regression coverage checks that the assistant moves into Home, Weight, and Settings containers as navigation changes.


## Full-body floating character presentation

The interactive contextual helper and the separate floating assistant use four new, transparent SVG character assets under `assets/characters/`. Each design has a visible head, torso, arms, legs, and feet, with gradients and restrained shadows to suggest depth without a real-time 3D engine.

- The character artwork is not placed inside a circular avatar, tile, or fixed image frame.
- The assistant remains a real, keyboard-accessible button with a sufficiently large touch target; the character itself floats freely above the interface.
- The contextual helper's text panel remains separate from the character artwork and continues to provide short, optional guidance.
- The four square mascot overview cards and their original WebP artwork are unchanged.
- All four full-body SVGs are included in the service-worker app shell so they remain available offline.
- Motion is restrained and disabled when the operating system requests reduced motion.
- The new SVGs are small, local assets; there is no 3D runtime, remote asset dependency, or native-app requirement.


### Screen-transition state isolation

When navigation changes the active screen, close any floating-companion dialogue, cancel pending interaction timers, clear transient presentation actions, and reset the avatar, speaker name, and localized prompt to the new screen's default character. A previous screen's temporary interaction must never leak into the next screen. A valid calculation on the destination screen may then produce its own explicit result reaction.
