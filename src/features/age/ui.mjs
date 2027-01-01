import { calculateAgeParts } from "./calculation.mjs";
import { localDateInputValue } from "../../core/local-date.mjs";

export function initializeAgeFeature({
  getElement,
  translate,
  getLanguage,
  getLocalDateInputValue = localDateInputValue
}) {
  const $ = getElement;

  function refreshAge() {
    const birth = $("ageBirth").value;
    const asOf = $("ageAsOf").value;
    const result = calculateAgeParts(birth, asOf);

    if (!birth || !asOf) {
      $("ageOutput").textContent = "—";
      $("ageStatus").textContent = translate("ageInvalid");
      return;
    }
    if (!result) {
      $("ageOutput").textContent = "—";
      $("ageStatus").textContent = translate("ageFuture");
      return;
    }

    const words = getLanguage() === "my"
      ? ["နှစ်", "လ", "ရက်"]
      : getLanguage() === "hi"
        ? ["वर्ष", "महीने", "दिन"]
        : ["years", "months", "days"];
    $("ageOutput").textContent =
      result.years + " " + words[0] + ", " +
      result.months + " " + words[1] + ", " +
      result.days + " " + words[2];
    $("ageStatus").textContent = "";
  }

  $("ageBirth").addEventListener("input", refreshAge);
  $("ageAsOf").addEventListener("input", refreshAge);
  $("ageToday").onclick = () => {
    $("ageAsOf").value = getLocalDateInputValue();
    refreshAge();
  };
  $("ageReset").onclick = () => {
    $("ageBirth").value = "";
    $("ageAsOf").value = getLocalDateInputValue();
    refreshAge();
  };
  $("ageAsOf").value = getLocalDateInputValue();

  return refreshAge;
}
