export function registerServiceWorker({
  navigatorRef = globalThis.navigator,
  windowRef = globalThis.window,
  documentRef = globalThis.document
} = {}) {
  if (!navigatorRef || !("serviceWorker" in navigatorRef)) return;

  windowRef.addEventListener("load", () => {
    const hadController = !!navigatorRef.serviceWorker.controller;
    let refreshing = false;
    navigatorRef.serviceWorker.addEventListener("controllerchange", () => {
      if (hadController && !refreshing) {
        refreshing = true;
        windowRef.location.reload();
      }
    });
    navigatorRef.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(registration => {
      const checkForUpdate = () => registration.update().catch(() => {});
      checkForUpdate();
      windowRef.setInterval(() => {
        if (documentRef.visibilityState === "visible") checkForUpdate();
      }, 30000);
      documentRef.addEventListener("visibilitychange", () => {
        if (documentRef.visibilityState === "visible") checkForUpdate();
      });
    }).catch(() => {});
  });
}
