import { readStoredJson, writeStoredJson } from "../../core/storage.mjs";

const HISTORY_KEY = "orbit-rates";

export function readHistory(storage = () => globalThis.localStorage) {
  try {
    const value = readStoredJson(HISTORY_KEY, [], storage);
    return Array.isArray(value)
      ? value.filter(item =>
          item &&
          typeof item === "object" &&
          !Array.isArray(item) &&
          typeof item.date === "string" &&
          Number.isFinite(Date.parse(item.date)) &&
          typeof item.from === "string" &&
          typeof item.to === "string" &&
          typeof item.rate !== "boolean" &&
          item.rate !== null &&
          String(item.rate).trim() !== "" &&
          Number.isFinite(Number(item.rate)) &&
          Number(item.rate) > 0
        )
      : [];
  } catch {
    return [];
  }
}

export function writeHistory(entries, storage = () => globalThis.localStorage) {
  try {
    writeStoredJson(HISTORY_KEY, Array.isArray(entries) ? entries : [], storage);
    return true;
  } catch (error) {
    console.warn("ORBIT could not save local history", error);
    return false;
  }
}

export function csvSafeCell(value) {
  const raw = String(value ?? "");
  const safe = typeof value === "string" && /^[\s]*[=+@\-\t\r]/.test(raw)
    ? "'" + raw
    : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function initializeHistoryFeature({
  getElement,
  translate,
  getLanguage = () => "en",
  formatNumber,
  getStorage = () => globalThis.localStorage,
  getWindow = () => window,
  getDocument = () => document,
  getBlob = () => Blob,
  confirmAction = message => window.confirm(message)
}) {
  const $ = getElement;
  const tr = translate;
  const fmt = value => formatNumber(value, getLanguage());
  const windowRef = getWindow();
  const documentRef = getDocument();
  const BlobConstructor = getBlob();

  function render() {
    const query = $("historySearch").value.trim().toLocaleLowerCase();
    const items = readHistory(getStorage)
      .map((item, index) => ({ ...item, index }))
      .filter(item =>
        [item.from, item.to, item.source].some(value =>
          String(value ?? "").toLocaleLowerCase().includes(query)
        )
      )
      .reverse();

    const body = $("history");
    body.replaceChildren();
    if (!items.length) {
      const row = documentRef.createElement("tr");
      const cell = documentRef.createElement("td");
      cell.colSpan = 5;
      cell.className = "muted";
      cell.textContent = tr("historyEmpty");
      row.append(cell);
      body.append(row);
      return;
    }

    const locale = getLanguage() === "my" ? "my-MM" : getLanguage() === "hi" ? "hi-IN" : "en-IN";
    for (const item of items) {
      const row = documentRef.createElement("tr");
      const dateCell = documentRef.createElement("td");
      const date = new Date(item.date);
      dateCell.textContent = Number.isNaN(date.getTime()) ? "—" : date.toLocaleString(locale);
      const pairCell = documentRef.createElement("td");
      pairCell.textContent = String(item.from ?? "") + " → " + String(item.to ?? "");
      const rateCell = documentRef.createElement("td");
      rateCell.textContent = Number.isFinite(Number(item.rate)) ? fmt(item.rate) : "—";
      const sourceCell = documentRef.createElement("td");
      sourceCell.textContent = String(item.source ?? "");
      const actionCell = documentRef.createElement("td");
      const remove = documentRef.createElement("button");
      remove.type = "button";
      remove.className = "btn danger";
      remove.dataset.del = String(item.index);
      remove.textContent = tr("delete");
      remove.setAttribute("aria-label", `${tr("delete")}: ${item.from} → ${item.to}`);
      actionCell.append(remove);
      row.append(dateCell, pairCell, rateCell, sourceCell, actionCell);
      body.append(row);
    }
  }

  function addRate(entry) {
    const history = readHistory(getStorage);
    history.push(entry);
    if (!writeHistory(history.slice(-500), getStorage)) return false;
    render();
    return true;
  }

  function handleDelete(event) {
    const button = event.target.closest("[data-del]");
    if (!button) return;
    const index = Number(button.dataset.del);
    if (!Number.isInteger(index) || index < 0) return;
    const history = readHistory(getStorage);
    if (index >= history.length) return;
    history.splice(index, 1);
    if (!writeHistory(history, getStorage)) {
      $("historyStatus").textContent = tr("historyStorageError");
      return;
    }
    $("historyStatus").textContent = "";
    render();
  }

  function clear() {
    if (!confirmAction(tr("clearHistoryConfirm"))) return;
    if (!writeHistory([], getStorage)) {
      $("historyStatus").textContent = tr("historyStorageError");
      return;
    }
    $("historyStatus").textContent = "";
    render();
  }

  function exportCsv() {
    const rows = [
      ["date", "from", "to", "rate", "source"],
      ...readHistory(getStorage).map(item => [item.date, item.from, item.to, item.rate, item.source])
    ];
    const csv = rows.map(row => row.map(csvSafeCell).join(",")).join("\r\n");
    const blob = new BlobConstructor(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const url = windowRef.URL.createObjectURL(blob);
    const anchor = documentRef.createElement("a");
    anchor.href = url;
    anchor.download = "orbit-rate-history.csv";
    anchor.click();
    windowRef.setTimeout(() => windowRef.URL.revokeObjectURL(url), 1000);
  }

  $("history").addEventListener("click", handleDelete);
  $("historySearch").addEventListener("input", () => {
    $("historyStatus").textContent = "";
    render();
  });
  $("clearHistory").addEventListener("click", clear);
  $("exportCsv").addEventListener("click", exportCsv);

  return { render, addRate, read: () => readHistory(getStorage), write: entries => writeHistory(entries, getStorage) };
}
