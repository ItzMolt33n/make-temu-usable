// Synthetic contract. Never ship these selectors or import them in production.
(() => {
  "use strict";
  const candidate = "[data-slot]";
  const within = (parent, selector) => {
    const matches = parent.querySelectorAll(selector);
    return matches.length === 1 ? matches[0] : null;
  };
  const direct = (parent, slot) => within(parent, ':scope > [data-slot="'+slot+'"]');
  function detect(mount) {
    const root = within(mount, ":scope > article[data-sku]");
    const identity = location.hash || "#bed";
    if (!["#bed","#cover"].includes(identity) || !root || "#"+root.dataset.sku !== identity ||
        mount.querySelector("dialog[open], [aria-modal=true], [role=dialog], [data-sensitive]")) return null;
    const sheet = direct(root,"sheet");
    const summary = sheet && direct(sheet,"summary");
    const gallery = sheet && direct(sheet,"gallery");
    if (!summary || !gallery?.querySelector("button[aria-pressed]") ||
        !direct(summary,"title")?.matches("h1") || !direct(summary,"buy")?.matches("button") ||
        !direct(summary,"details") ||
        !within(summary,'[data-slot=details] > output[data-slot=price]') ||
        !direct(summary,"controls")?.querySelector("input[type=radio]") || !direct(summary,"delivery")) return null;
    const cart = within(root,":scope > header a[data-cart]");
    const floating = direct(root,"floating");
    const priceRow = direct(summary,"details");
    const roles = {
      app:root, sheet:root, similar:root, floating:root, reviews:root,
      gallery:sheet, summary:sheet, title:summary, details:summary, controls:summary,
      delivery:summary, buy:summary, warranty:summary, minimum:summary, clock:summary,
      seller:direct(summary,"meta"), popular:direct(summary,"meta"), rating:direct(summary,"meta"),
      price:priceRow, reference:priceRow, discount:priceRow
    };
    return {
      root, identity, cart, floating,
      role(node) {
        const slot = node.dataset.slot;
        if (slot === "choice" && node.matches("select,button") &&
            node.closest("[data-slot=controls]") === direct(summary,"controls")) return slot;
        if (Object.hasOwn(roles,slot) && node.parentElement === roles[slot]) return slot;
      },
      repeated(node,role) {
        if (role !== "discount") return false;
        const buy = direct(summary,"buy");
        return buy.matches(":enabled") && buy.childNodes.length === 1 &&
          ["Agregar al carrito","Add to cart"].some(label => buy.textContent === node.textContent+" · "+label);
      },
      separate(node) {
        // Only this closed, fully known recommendation template is separable.
        const expected = document.querySelector("#mtu-recommendations")?.content.firstElementChild;
        if (!expected || node.contains(document.activeElement)) return false;
        const attrs = node.getAttributeNames().filter(key => key !== "data-mtu-part");
        return node.tagName === expected.tagName && attrs.length === expected.attributes.length &&
          attrs.every(key => node.getAttribute(key) === expected.getAttribute(key)) &&
          node.childNodes.length === expected.childNodes.length &&
          [...node.childNodes].every((child,i) => child.isEqualNode(expected.childNodes[i]));
      },
      dependencies(el) {
        if (el.closest("[data-slot=buy]") || el === summary) return [direct(priceRow,"discount")];
        return [];
      }
    };
  }
  window.mtuDemoAdapter = {mount:()=>document.getElementById("shop"), detect, candidate,
    attributes:["data-slot","data-sensitive","data-cart","data-sku","aria-pressed"]};
})();
