export function calculateAgeParts(birthValue, asOfValue) {
  if (!birthValue || !asOfValue) return null;

  const birth = new Date(birthValue + "T00:00:00Z");
  const asOf = new Date(asOfValue + "T00:00:00Z");
  if (!Number.isFinite(birth.getTime()) || !Number.isFinite(asOf.getTime()) || birth > asOf) return null;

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
