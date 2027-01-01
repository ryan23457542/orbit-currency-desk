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
    $("localDate").textContent = new Intl.DateTimeFormat(locale, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(now);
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
