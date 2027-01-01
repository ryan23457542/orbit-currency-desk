import { calculateDateDifferenceDays } from "./date-math.mjs";
import { localDateInputValue } from "../../core/local-date.mjs";

export function initializeCalendarFeature({
  getElement,
  translate,
  getLanguage,
  getDocument = () => document,
  getLocalDateInputValue = localDateInputValue
}) {
  const $ = getElement;
  const documentRef = getDocument;
  let calendarViewDate = new Date();

  function renderCalendar() {
    const locale = getLanguage() === "my" ? "my-MM" : getLanguage() === "hi" ? "hi-IN" : "en-IN";
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    $("calendarMonthTitle").textContent = new Intl.DateTimeFormat(locale, {
      month: "long",
      year: "numeric"
    }).format(new Date(year, month, 1));

    const weekdays = $("calendarWeekdays");
    const days = $("calendarDays");
    weekdays.replaceChildren();
    days.replaceChildren();

    const headerRow = documentRef().createElement("div");
    headerRow.className = "calendar-weekday-row";
    headerRow.setAttribute("role", "row");
    for (let i = 0; i < 7; i++) {
      const day = new Date(Date.UTC(2024, 0, 7 + i));
      const cell = documentRef().createElement("div");
      cell.className = "calendar-weekday";
      cell.setAttribute("role", "columnheader");
      cell.textContent = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(day);
      headerRow.appendChild(cell);
    }
    weekdays.appendChild(headerRow);

    const offset = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    const today = getLocalDateInputValue();
    for (let week = 0; week < 6; week++) {
      const row = documentRef().createElement("div");
      row.className = "calendar-week";
      row.setAttribute("role", "row");
      for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
        const index = week * 7 + dayIndex;
        const cell = documentRef().createElement("div");
        cell.className = "calendar-day";
        cell.setAttribute("role", "cell");
        const number = index - offset + 1;
        if (number > 0 && number <= count) {
          cell.textContent = new Intl.NumberFormat(locale, { useGrouping: false }).format(number);
          const dateValue = year + "-" + String(month + 1).padStart(2, "0") +
            "-" + String(number).padStart(2, "0");
          if (dateValue === today) {
            cell.classList.add("is-today");
            cell.setAttribute("aria-current", "date");
          }
        } else {
          cell.setAttribute("aria-hidden", "true");
        }
        row.appendChild(cell);
      }
      days.appendChild(row);
    }
  }

  function shiftCalendarMonth(amount) {
    calendarViewDate = new Date(
      calendarViewDate.getFullYear(),
      calendarViewDate.getMonth() + amount,
      1
    );
    renderCalendar();
  }

  function refreshCalendarDifference() {
    const from = $("calendarFrom").value;
    const to = $("calendarTo").value;
    if (!from || !to) {
      $("calendarDifferenceOutput").textContent = "—";
      $("calendarDifferenceStatus").textContent = translate("calendarPickBoth");
      return;
    }
    const days = calculateDateDifferenceDays(from, to);
    if (days === null) {
      $("calendarDifferenceOutput").textContent = "—";
      $("calendarDifferenceStatus").textContent = translate("calendarInvalid");
      return;
    }
    const locale = getLanguage() === "my" ? "my-MM" : getLanguage() === "hi" ? "hi-IN" : "en-IN";
    const formatted = new Intl.NumberFormat(locale).format(days);
    $("calendarDifferenceOutput").textContent =
      days === 1 ? translate("calendarOneDay") :
        translate("calendarDays").replace("{days}", formatted);
    $("calendarDifferenceStatus").textContent = "";
  }

  $("calendarPrev").addEventListener("click", () => shiftCalendarMonth(-1));
  $("calendarNext").addEventListener("click", () => shiftCalendarMonth(1));
  $("calendarFrom").addEventListener("input", refreshCalendarDifference);
  $("calendarTo").addEventListener("input", refreshCalendarDifference);

  return { renderCalendar, refreshCalendarDifference };
}
