export function initializeDateTimeFeature({
  getElement,
  getLanguage,
  isActive = () => true,
  getWindow = () => window,
  getDocument = () => document
}) {
  const $ = getElement;
  const windowRef = getWindow();
  const documentRef = getDocument();

  function updateLocalDateTime() {
    const now = new Date();
    const locale = getLanguage() === "my" ? "my-MM" : getLanguage() === "hi" ? "hi-IN" : "en-IN";
    $("localClock").textContent = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23"
    }).format(now);
    const formattedDate = new Intl.DateTimeFormat(locale, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(now);
    if (getLanguage() === "my" && !/[\\u1000-\\u109F]/.test(formattedDate)) {
      const weekdays = ["တနင်္ဂနွေ", "တနင်္လာ", "အင်္ဂါ", "ဗုဒ္ဓဟူး", "ကြာသပတေး", "သောကြာ", "စနေ"];
      const months = ["ဇန်နဝါရီ", "ဖေဖော်ဝါရီ", "မတ်", "ဧပြီ", "မေ", "ဇွန်", "ဇူလိုင်", "ဩဂုတ်", "စက်တင်ဘာ", "အောက်တိုဘာ", "နိုဝင်ဘာ", "ဒီဇင်ဘာ"];
      const digits = new Intl.NumberFormat("my-MM", { useGrouping: false });
      $("localDate").textContent = `${weekdays[now.getDay()]}၊ ${digits.format(now.getDate())} ${months[now.getMonth()]} ${digits.format(now.getFullYear())}`;
    } else {
      $("localDate").textContent = formattedDate;
    }
    const parts = new Intl.DateTimeFormat(locale, { timeZoneName: "long" }).formatToParts(now);
    $("localTimeZone").textContent =
      parts.find(part => part.type === "timeZoneName")?.value ||
      Intl.DateTimeFormat().resolvedOptions().timeZone || "—";
  }

  windowRef.setInterval(() => {
    if (isActive() && documentRef.visibilityState === "visible") updateLocalDateTime();
  }, 1000);
  documentRef.addEventListener("visibilitychange", () => {
    if (isActive() && documentRef.visibilityState === "visible") updateLocalDateTime();
  });

  return updateLocalDateTime;
}
