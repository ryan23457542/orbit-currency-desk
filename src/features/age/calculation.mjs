function parseAgeDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return null;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day) return null;

  return date;
}

export function calculateAgeParts(birthValue, asOfValue) {
  if (!birthValue || !asOfValue) return null;

  const birth = parseAgeDate(birthValue);
  const asOf = parseAgeDate(asOfValue);
  if (!birth || !asOf || birth > asOf) return null;

  const birthYear = birth.getUTCFullYear();
  const birthMonth = birth.getUTCMonth();
  const birthDay = birth.getUTCDate();
  const asOfYear = asOf.getUTCFullYear();
  const asOfMonth = asOf.getUTCMonth();
  const asOfTime = asOf.getTime();
  const daysInMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  let years = asOfYear - birthYear;
  const anniversaryDay = Math.min(birthDay, daysInMonth(birthYear + years, birthMonth));
  if (Date.UTC(birthYear + years, birthMonth, anniversaryDay) > asOfTime) years--;

  let months = (asOfYear - (birthYear + years)) * 12 + asOfMonth - birthMonth;
  const monthAnchor = offset => {
    const index = birthYear * 12 + birthMonth + years * 12 + offset;
    const year = Math.floor(index / 12);
    const month = index - year * 12;
    return Date.UTC(year, month, Math.min(birthDay, daysInMonth(year, month)));
  };

  let anchor = monthAnchor(months);
  if (anchor > asOfTime) {
    months--;
    anchor = monthAnchor(months);
  }

  const days = Math.round((asOfTime - anchor) / 86400000);
  return { years, months, days };
}
