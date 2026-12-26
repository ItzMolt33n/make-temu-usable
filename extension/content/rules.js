(() => {
  "use strict";
  // The adapter must identify the component locally and vouch for its context.
  // A word match on the document is never enough.
  function leaf(el, pattern) {
    if (!el.matches("span, s, p, div") || el.childNodes.length !== 1 ||
        el.firstChild.nodeType !== Node.TEXT_NODE || el.tabIndex >= 0 ||
        el.isContentEditable || el.closest("a, button, label, [role], [tabindex], [title], [onclick]") ||
        [...el.attributes].some(a => /^(aria-|on)/i.test(a.name))) return false;
    return pattern.test(el.textContent.trim());
  }

  function equivalent(link, other) {
    if (!link?.matches("a[href]") || !other?.matches("a[href]") || link === other ||
        link.href !== other.href || link.target !== other.target ||
        link.matches("[download],[title],[aria-describedby],[aria-labelledby]") || other.matches("[download]") ||
        link.querySelector(":not(svg,svg *),title,desc,[aria-label],[tabindex]") ||
        [...link.children].some(child => !child.matches('svg[aria-hidden="true"]')) ||
        link.textContent.trim() !== other.textContent.trim() ||
        link.getAttribute("aria-label") !== other.getAttribute("aria-label") ||
        other.closest("[inert], [hidden], [aria-hidden=true], [aria-disabled=true], dialog") ||
        other.tabIndex < 0 || !other.checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true}) ||
        getComputedStyle(other).pointerEvents === "none") return false;
    const r = other.getBoundingClientRect();
    const x = r.left+r.width/2, y = r.top+r.height/2;
    return r.width > 0 && r.height > 0 && other.contains(document.elementFromPoint(x,y));
  }

  // Parts with their own presentation. The stylesheet decides how each one looks.
  const styled = new Set(["sheet","gallery","summary","title","seller","price","minimum",
    "details","controls","delivery","buy","reviews","rating","option","warranty","choice",
    "mx-price-row","mx-title","mx-price","mx-minimum","mx-shipping","mx-buy","mx-buy-now","mx-options","mx-discount",
    "mx-sku-row","mx-extra-buy","mx-nav-account","mx-nav-help","mx-nav-language","mx-fast","mx-seller",
    "mx-panel","mx-gallery","mx-detail","mx-stock","mx-timer","mx-deadline",
    "mtu-cart","mtu-cart-note","mtu-cart-pay","mtu-cart-paypal","mtu-flat","mtu-chip","mtu-card","mtu-tag","mtu-explore","mtu-banner","mtu-icons"]);
  const hidden = new Set(["mx-app","mx-season","mx-repeat-photo","mx-campaign","mx-sales","mtu-ad","mtu-promo"]);
  mtu.classify = (node, role, page) => {
    if (styled.has(role)) return role;
    if (hidden.has(role)) return "hide";
    switch (role) {
      case "app":
        return leaf(node, /^(Descarga la app|Download the app)$/i) ? "hide" : null;
      case "popular":
        return leaf(node, /^[0-9.,]+[kKmM]?\+? (ventas|sold)$/) ? "hide" : null;
      case "discount":
      case "reference": {
        const format = role === "discount" ? /^\d{1,3} % OFF$/ : /^MX\$[\d,]+\.\d{2}$/;
        if (!leaf(node, format)) return null;
        return page.repeated(node, role) ? "hide" : "quiet";
      }
      case "clock":
        return leaf(node, /^(Termina el|Ends on) .+/) ? "steady" : null;
      case "similar":
        return page.separate(node) ? "hide" : null;
      case "floating":
        return equivalent(node, page.cart) ? "hide" : null;
      default: return null;
    }
  };
})();
