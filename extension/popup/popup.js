(() => {
  "use strict";
  const msg = name => chrome.i18n.getMessage(name);
  // Same languages as _locales. Any other one shows the English strings.
  const ui = chrome.i18n.getUILanguage(), short = ui.split("-")[0];
  document.documentElement.lang = short === "es" ? "es-MX" : ["fr","de","it","pt"].includes(short) ? ui : "en";
  const button = document.querySelector("button");
  const state = document.querySelector("[role=status]");
  const alert = document.querySelector("[role=alert]");
  let confirmed, saving = false;
  function show(enabled) {
    confirmed = enabled;
    button.disabled = false;
    button.textContent = msg(enabled ? "restore" : "clean");
    state.textContent = msg(enabled ? "on" : "off");
    alert.textContent = "";
  }
  // The label changes only after Chrome confirms the write. One write at a time,
  // so a late storage event can never decide the next change.
  async function toggle() {
    if (saving) return;
    saving = true;
    const next = !confirmed;
    alert.textContent = "";
    try {
      await mtu.save(next);
      show(next);
    } catch {
      alert.textContent = msg("error");
    } finally {
      saving = false;
    }
  }
  mtu.watch(show, () => { alert.textContent = msg("readError"); });
  button.addEventListener("click", toggle);
})();
