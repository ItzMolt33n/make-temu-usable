(() => {
  "use strict";
  const key = "mtuEnabled";
  // Builds with three modes stored {mode, similar} here. Only "original" meant
  // no cleaning. The next save replaces it, so page scripts never write.
  const legacy = "mtuPreferences";
  function resolve(stored) {
    if (typeof stored[key] === "boolean") return stored[key];
    return stored[legacy]?.mode !== "original";
  }
  function watch(onValue, onError = () => {}) {
    let changed = false;
    chrome.storage.onChanged.addListener((events, area) => {
      if (area !== "local" || !Object.hasOwn(events, key)) return;
      changed = true;
      onValue(resolve({[key]:events[key].newValue}));
    });
    chrome.storage.local.get([key,legacy]).then(stored => {
      if (!changed) onValue(resolve(stored));
    }, () => { if (!changed) onError(); });
  }
  async function save(enabled) {
    await chrome.storage.local.set({[key]:enabled});
    // The new key already wins. A failed cleanup must not report a failed save.
    await chrome.storage.local.remove(legacy).catch(() => {});
  }
  globalThis.mtu = {watch, save};
})();
