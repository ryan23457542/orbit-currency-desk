# ORBIT Character Interaction & Entertainment Design

**Status:** First design proposal for founder review.  
**Scope:** Existing four character roles, their placement, contextual dialogue, lightweight entertainment, accessibility, and behavioral guardrails.  
**Languages:** English, Myanmar, Hindi.  
**Implementation note:** The current repository contains emoji stand-ins for the four roles, not the original selected character artwork. This specification preserves the four roles and defines replaceable artwork slots; it does not invent replacement character designs.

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

Use a small set of static expressions or a brief one-shot motion:
- Welcome: gentle wave on first setup.
- Guide: point toward the relevant input or unit selector.
- Success: small nod or short sparkle beside—not over—the result.
- Help: attentive expression; no alarm face or red flashing.

No looping idle animation, surprise audio, flashing, confetti covering results, or motion that delays a calculation. Respect reduced-motion settings.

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

**Review gate:** Do not substitute new artwork for the founder's previously selected character images. The current source contains only emoji stand-ins; attach or point to the original four illustrations before the final visual integration.
