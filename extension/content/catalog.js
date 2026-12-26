(() => {
  "use strict";
  // Site language is independent of Chrome's popup language and of the currency.
  const languages = {
    es:["Ver título completo","Mostrar menos",/^(valor mínimo del pedido|pedido mínimo|importe mínimo)/i,/^(envío|enviado por)/i,/^(entrega|la entrega|preorden|recíbelo)/i,/^garantía de pedidos/i,/^(anuncio|patrocinado)$/i,/^descarga la app de temu$/i],
    en:["Show full title","Show less",/^(minimum order|min\. order)/i,/^((free )?shipping|shipped by)/i,/^(delivery|fastest delivery|arrives|pre-order)/i,/^order guarantee/i,/^(ad|sponsored|advertisement)$/i,/^download the temu app$/i],
    fr:["Voir le titre complet","Afficher moins",/^(montant minimum|commande minimum|minimum de commande)/i,/^(livraison gratuite|expédition)/i,/^(livraison|arrivée)/i,/^garantie de commande/i,/^(publicité|sponsorisé|annonce)$/i,/^téléchargez l.application temu$/i],
    de:["Vollständigen Titel anzeigen","Weniger anzeigen",/^mindestbestell/i,/^(kostenloser )?versand/i,/^(lieferung|schnellste lieferung)/i,/^bestellgarantie/i,/^(anzeige|gesponsert)$/i,/^temu.app herunterladen$/i],
    pt:["Ver título completo","Mostrar menos",/^(valor mínimo|pedido mínimo)/i,/^(frete|envio)/i,/^(entrega|chega)/i,/^garantia do pedido/i,/^(anúncio|patrocinado)$/i,/^baixe o app da temu$/i],
    it:["Mostra titolo completo","Mostra meno",/^(ordine minimo|importo minimo)/i,/^spedizione/i,/^consegna/i,/^garanzia dell.ordine/i,/^(annuncio|sponsorizzato)$/i,/^scarica l.app temu$/i]
  };
  const group = '[role="group"]';
  const tile = '[data-tooltip^="goodContainer-"],[data-tooltip*="GoodsImage-"]';
  const info = '[data-id="module"] [role="button"]';
  const path = /^\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?([^/]*)$/i;
  function route() {
    if (/^\/[a-z]{2}(?:-[a-z]{2,4})?$/i.test(location.pathname)) return "home";
    // Best sellers, new arrivals and similar lists live one folder down.
    if (/^\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?channel\/[\w-]+\.html$/i.test(location.pathname)) return "list";
    const match = location.pathname.match(path);
    if (!match) return "";
    const slug = match[1];
    // Only the cart page itself. Checkout, payment and addresses stay excluded.
    if (/^(?:shopping_)?cart\.html$/i.test(slug)) return "cart";
    if (/^(?:cart|shopping_cart|checkout|pay(?:ment)?|order|login|sign[_-]?in|address|account|verification|captcha|security)(?:[_.-]|$)/i.test(slug)) return "";
    if (/^(?:.+-g-\d+|goods)\.html$/i.test(slug)) return "product";
    if (/^(?:index\.html)?$/i.test(slug)) return "home";
    return /^(?:search_result|search|category|categories|channel|.+-cat-\d+|.*-o\d*-\d+)\.html$/i.test(slug) ? "list" : "";
  }
  function language() {
    const key = document.documentElement.lang.toLowerCase().split(/[-_]/)[0];
    return languages[key] || languages.en;
  }
  function kind(node,words) {
    const label = (node.getAttribute("aria-label") || node.textContent).trim();
    return ["minimum","shipping","delivery","guarantee"].find((_,i)=>words[i+2].test(label));
  }
  // Use a non-interactive glyph inside each original information target.
  // Do not redirect a click to a stale target or recreate commercial copy.
  const glyphs = {
    shipping:"M2 5h12v11H9M5 16H2V5M14 9h4l4 4v3h-2m-4 0h-2M9 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
    delivery:"M3 6h18v15H3zM3 10h18M8 3v5m8-5v5m-7 7 2 2 4-4",
    minimum:"M4 9.5h16L18 20.5H6zM8 9.5 10 4h4l2 5.5M10 13v4m4-4v4",
    guarantee:"M4.5 5 12 2.5 19.5 5v7.5Q19 18 12 21.5 5 18 4.5 12.5ZM8.5 11.5 11 14l4.5-4.5"
  };
  const hints = new Map();
  const symbols = {
    "mx-nav-account":"M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 6 0 0 1 16 0v2",
    "mx-nav-help":"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3Q12 12.5 12 14M12 17h.01",
    "mx-nav-language":"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z",
    "mx-fast":"M13 2 4 14h7l-1 8 10-13h-8z",
    "mx-seller":"M3 10 5 4h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M5 13v7h14v-7M10 20v-5h4v5"
  };
  function makeGlyph(path) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns,"svg");
    const line = document.createElementNS(ns,"path");
    svg.setAttribute("viewBox","0 0 24 24");
    svg.setAttribute("aria-hidden","true");
    line.setAttribute("d",path);
    svg.append(line);
    return svg;
  }
  function attachHint(target,role) {
    const glyph = makeGlyph(symbols[role]);
    glyph.dataset.mtuGlyph=role;
    target.prepend(glyph);
    // Native header menus own their hover and focus surfaces.
    if (role.startsWith("mx-nav-")) {
      hints.set(target,{glyph,role,update(){},remove(){glyph.remove();hints.delete(target);}});
      return;
    }
    const tab = target.tabIndex<0 && !target.hasAttribute("tabindex");
    if (tab) target.tabIndex=0;
    const controller = new AbortController();
    const signal = controller.signal;
    let tooltip;
    function hide() {
      tooltip?.remove();
      tooltip=null;
    }
    function update() {
      if (!tooltip) return;
      const shown = target.cloneNode(true);
      for (const part of shown.querySelectorAll('[data-mtu-part="hide"]')) part.remove();
      const visible = shown.textContent.trim();
      const label = target.getAttribute("aria-label") || "";
      const name = target.querySelector("img[alt]")?.alt || "";
      const value = label.includes(visible) ? label : visible;
      const message = name && !value.includes(name) ? value+" · "+name : value;
      if (tooltip.textContent!==message) tooltip.textContent=message;
      const r=target.getBoundingClientRect();
      const w=tooltip.offsetWidth, h=tooltip.offsetHeight;
      tooltip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+"px";
      tooltip.style.top=(r.bottom+h+12<innerHeight?r.bottom+6:Math.max(8,r.top-h-6))+"px";
    }
    function show() {
      if (!tooltip) {
        tooltip=document.createElement("div");
        tooltip.dataset.mtuTooltip="";
        tooltip.setAttribute("role","tooltip");
        document.body.append(tooltip);
      }
      update();
    }
    target.addEventListener("pointerenter",show,{signal});
    target.addEventListener("pointerleave",hide,{signal});
    target.addEventListener("focus",show,{signal});
    target.addEventListener("blur",hide,{signal});
    window.addEventListener("keydown",e=>{if(e.key==="Escape") hide();},{signal});
    window.addEventListener("scroll",hide,{signal,capture:true});
    window.addEventListener("resize",hide,{signal});
    hints.set(target,{glyph,role,update,remove(){
      controller.abort();
      hide();
      glyph.remove();
      if (tab && target.getAttribute("tabindex")==="0") target.removeAttribute("tabindex");
      hints.delete(target);
    }});
  }
  function clearHints() {
    for (const hint of hints.values()) hint.remove();
  }
  function refreshHints(changed,box,header) {
    const inScope = node => box.contains(node) || header?.contains(node);
    for (const [node,hint] of hints) {
      if (!inScope(node) || hint.glyph.parentNode!==node || node.dataset.mtuPart!==hint.role) hint.remove();
      else if (changed.has(node)) hint.update();
    }
    for (const node of changed) {
      const role = node.dataset?.mtuPart;
      if (Object.hasOwn(symbols,role) && !hints.has(node) && inScope(node)) attachHint(node,role);
    }
  }
  const icons = new Map();
  function clearIcons() {
    for (const icon of icons.values()) icon.remove();
    icons.clear();
  }
  function drawIcons(box,words) {
    for (const [target,icon] of icons) {
      if (!box.contains(target) || icon.parentNode!==target || !target.matches(info) ||
          icon.dataset.mtuIcon!==kind(target,words)) {
        icon.remove();
        icons.delete(target);
      }
    }
    for (const target of box.querySelectorAll(info)) {
      if (icons.has(target) || target.closest('dialog,[role="dialog"],[inert]')) continue;
      const name = kind(target,words);
      if (!name || !target.matches("div,button") || target.querySelector("input,select,button")) continue;
      const svg=makeGlyph(glyphs[name]);
      svg.dataset.mtuIcon=name;
      target.prepend(svg);
      icons.set(target,svg);
    }
  }
  // True dialogs may own scroll lock or focus. Only suppress plain floating ads.
  const floating = '[role="complementary"],aside,[role="region"],[popover]';
  function promotion(el,words) {
    if (!el.matches(floating) || el.closest('dialog,[role="dialog"],[aria-modal="true"],form') ||
        el.matches('[tabindex],[onclick],[aria-live],[aria-label],[title]') ||
        el.querySelector('input,button,a,select,textarea,form,img,video,[role],[tabindex],[aria-label],[aria-live],[title],[onclick]')) return false;
    const value=el.textContent.trim();
    return (words[7].test(value) || /^(Spin to win|Gira y gana|Tournez pour gagner|Drehen und gewinnen|Gire e ganhe|Gira e vinci)!?$/i.test(value))
      && getComputedStyle(el).position==="fixed";
  }
  function headerApp(el,header,words) {
    return header?.contains(el) && el.parentElement?.parentElement===header &&
      el.matches('div:has(> [role="button"]:only-child)') &&
      !el.querySelector('a,input,button,[role="dialog"],[title],[aria-label],[aria-live]') &&
      !el.contains(document.activeElement) && words[7].test(el.textContent.trim());
  }
  // Badges, sales counters and similar decorations inside any product card.
  const cardCandidates = '[data-tooltip^="goodContainer-"] :is([data-type="priceText"],[data-type="saleTips"],[data-type="noSaleTips"],[data-tag-text],[data-contrast-skip="true"],h2 > div > div,h3 > div > div)';
  const filterSlide = 'li[aria-roledescription="slide"]:has(> :is(h3,h4) > [role="button"])';
  // Home keeps its products. styles.css hides every other block around this list.
  const homeCandidates = [cardCandidates, filterSlide, "#home_recommend_list"].join(",");
  const compact = el => el.textContent.replace(/[\s\u200b-\u200f]/gu,"");
  const mixed = el => el.querySelector('a,button,[aria-live],[data-type="price"],[data-type="commentBenefit"]');
  // 91020 is Temu's own type for sales rankings, in every region checked.
  // Conditions stay readable whatever the type says.
  function promoTag(el) {
    const name=el.dataset.tagText || "";
    return !mixed(el) && (el.dataset.tagId==="91020" && !/cup[oó]n|coupon|\bleft\b|stock|shipping|minimum|returns|discount|\bads?\b|sponsor|descuento|devoluci|preventa|pre-?order/iu.test(name) ||
      /^(?:#\d+ \p{L}+|(?:artículo más vendido|más recomprados?|best.?sell(?:er|ing)|top rated|new arrivals?|mejor calificado|recién llegado|precio más bajo entre artículos similares|lowest price among similar items))(?!\p{L})/iu.test(name)) &&
      !/[$%€£]|envío|mínimo|cupón|disponible|queda\(|anuncio|patrocinado/iu.test(compact(el));
  }
  function cardPart(el) {
    const value=compact(el);
    if (!el.closest(group) || mixed(el)) return;
    if (el.matches('[data-type="priceText"]') && /^(últimodía|lastday)$/iu.test(value)) return "mtu-promo";
    if (el.matches('[data-type="saleTips"],[data-type="noSaleTips"]') &&
        /^(?:[\d.,]+[km]?\+?(?:ventas|sold)|en[\d.,]+[km]?\+?carritos|in[\d.,]+[km]?\+?carts){1,2}$/iu.test(value)) return "mtu-promo";
    if (el.matches(":is(h2,h3) > div > div") && /^(seleccióndestacada|toppick|almacénlocal|localwarehouse)$/iu.test(value)) return "mtu-promo";
    if (el.matches('[data-contrast-skip="true"]') && /^(vendedorestrella|tiendaestrella|starseller|starstore)$/iu.test(value)) return "mtu-promo";
    if (!el.dataset.tagText) return;
    if (promoTag(el)) return "mtu-promo";
    // Temu slides these tags through one short row. When a single useful tag is
    // left, it stays in place instead of alternating with an empty line.
    // Its line breaks carry no text.
    const row=[...el.parentElement.children].filter(n=>n.textContent.trim()), kept=row.filter(n=>!promoTag(n));
    if (el.parentElement.matches("[data-active]") && kept.length<row.length &&
        kept.every(n=>n.dataset.tagText===el.dataset.tagText)) return "mtu-tag";
  }
  function listing(root,header,identity,words) {
    const home=route()==="home";
    return {
      root,header,identity,
      role(el) {
        if (headerApp(el,header,words)) return "mx-app";
        if (promotion(el,words)) return "mtu-promo";
        if (!root.contains(el) || el.closest('form,[role="dialog"],[role="navigation"]')) return;
        if (home && el.id==="home_recommend_list") return "mtu-explore";
        // Home shows the product and its price. The store or brand badge scrolls on its own.
        if (home && el.matches('[data-tooltip^="goodContainer-"] [data-contrast-skip="true"]') && /^(?:marca|brand|tienda ?oficial)/i.test(el.textContent.trim()) && !el.querySelector('a,button,[role="button"]')) return "mtu-promo";
        // A shortcut to timed deals. The real filters and the sort order stay.
        if (el.matches(filterSlide) && !el.querySelector('[aria-controls],[aria-haspopup],[aria-pressed="true"],[aria-checked="true"],[aria-selected="true"]') &&
            /^(?:(?:ofertas que terminan hoy|(?:deals|offers) ending today)\s*){1,2}$/iu.test(el.textContent.trim())) return "mtu-promo";
        if (el.matches(cardCandidates)) return cardPart(el);
        if (el.matches(group) && el.querySelector(tile) && el.querySelector('h2,h3') &&
            el.querySelector('[data-type="price"]') && !el.querySelector(group) &&
            !el.querySelector('h1,form,input,select,[role="alert"],#goods_price')) {
          const ad = [...el.querySelectorAll('span,div')].some(n=>
            !n.childElementCount && !n.closest('h2,h3,a[role="button"],button') &&
            words[6].test(n.textContent.trim()) && n.getAttribute("aria-hidden")!=="true");
          return ad && !el.contains(document.activeElement) ? "mtu-ad" : "mtu-card";
        }
        if (el.matches('[data-type="saleTips"]') && el.closest(group) &&
            !el.childElementCount && !el.matches('[role],[tabindex],[title],[aria-label]') &&
            /^-?\d{1,2}\s*%\s*(OFF|DTO\.?)?$/i.test(el.textContent.trim())) return "mtu-banner";
      },
      // A tag depends on the others in its row.
      dependencies:(el,r)=>r.type==="childList" || /^data-tag-/.test(r.attributeName) ?
        el.closest("[data-active]:has(> [data-tag-text])")?.children || [] : []
    };
  }
  // Cart page. Rows, amounts and actions stay native. Only repeated or
  // promotional text is hidden, and never a minimum, a coupon or a limit.
  // Temu switches the inline position between sticky and relative, so neither value is required.
  const summary = 'div:has(> div > [data-checkout-boundary])';
  const actions = 'div:has(+ [data-checkout-boundary]) [role="button"]';
  const notes = 'div[style*="position"]:has(+ div[style*="position"] [role="radio"]) > [role="button"]';
  const filters = 'div[style*="position"]:has([role="radio"]) [role="region"][id^="splide"]';
  const cartCandidates = [
    '#mainHeader > div > div > [role="region"]:first-child', '#mainHeader a[href][title] ~ *',
    '#sc_rec_title', '#sc_rec_title + div', summary, actions, '[data-checkout-boundary] ~ div',
    notes, filters,
    '[role="region"]:has([data-tooltip^="Unavaliable-Goods-"])',
    'div:has(> div > [data-countdown])', 'div[style*="--delay"]:has(> span > img)',
    'div:has(> div > span[aria-label]) > [role="button"]',
    '[role="button"][aria-describedby] > div:has([role="group"][aria-label])',
    '[role="button"][style*="background-color"] > div > div + div'
  ].join(",");
  const cartTerms = /cupón|coupon|mínimo|\bmín\b|minimum|\bmin\b|límite|limit |agotado|sold out|no disponible|unavailable|preventa|pre-?order/i;
  const minimum = /\bm[ií]n(?:\b|im|dest)/i;
  const blocked = /agotado|sold out|no disponible|unavailable|preventa|pre-?order/i;
  function cart(root,header,identity) {
    const plain = el => el.textContent.replace(/[\u200b-\u200f]/g,"").replace(/\s+/g," ").trim();
    const controls = 'a[href],input,select,textarea,form,button,[role="radio"],[role="alert"],[role="dialog"]';
    return {
      root,header,identity,
      role(el) {
        const value = plain(el);
        if (header?.contains(el)) {
          if (el.querySelector('input,select,form,nav,[role="navigation"],[role="alert"],[role="dialog"],#searchBar')) return;
          if (el.matches('[role="region"]')) return el.nextElementSibling ? "mtu-promo" : undefined;
          return el.matches("svg,img,span") || (el.matches("div") && !el.querySelector('a,button,[role="button"]')) ? "mtu-promo" : undefined;
        }
        if (!el.matches(cartCandidates)) return;
        const box = root.querySelector(summary);
        if (el===box) return "mtu-cart";
        // Checked before focus so that using a button does not bring its slogan back.
        if (el.matches(actions)) {
          const name = value+[...el.querySelectorAll("img[alt]")].map(n=>n.alt).join(" ");
          if (/paypal/i.test(name)) return "mtu-cart-paypal";
          if (el!==root.querySelector(actions) || blocked.test(value)) return;
          // A minimum stays on the button unless the notice above already states it.
          if (minimum.test(value) && ![...root.querySelectorAll(notes)].some(n=>n.getClientRects().length && minimum.test(plain(n)) && /\d/.test(plain(n)))) return;
          return "mtu-cart-pay";
        }
        if (el.contains(document.activeElement) || (box && el.contains(box))) return;
        if (el.id==="sc_rec_title") return "mtu-promo";
        if (el.matches("#sc_rec_title + div")) return el.querySelector(tile) && !el.querySelector('input,select,form,[role="radio"],[role="alert"]') ? "mtu-promo" : undefined;
        // The heading and its "see all" action remain for unavailable products.
        if (el.matches('[role="region"]:has([data-tooltip^="Unavaliable-Goods-"])')) return el.parentElement.parentElement.previousElementSibling?.querySelector('[role="button"]') ? "mtu-promo" : undefined;
        // Filters are redundant only while every one lists the same products.
        if (el.matches(filters)) {
          const counts = [...el.querySelectorAll('li[role="group"]')].map(n=>plain(n).match(/\((\d+)\)$/)?.[1]);
          return counts.length && counts.every(n=>n && n===counts[0]) ? "mtu-promo" : undefined;
        }
        if (el.matches(notes)) return /^(?:envío gratis|free shipping)\W*(?:increíble|amazing|incredible)?$/i.test(value) ? "mtu-promo" : "mtu-cart-note";
        if (el.matches('[role="button"][aria-describedby] > div')) {
          const left = value.match(/^(\d[\d.,]*)\s*(?:disponible(?:s|\(s\))?|available|left)$/i);
          return left && Number(left[1].replace(/[.,]/g,""))>=20 ? "mtu-promo" : undefined;
        }
        if (cartTerms.test(value) || el.querySelector(controls)) return;
        if (el.querySelector(":scope > div > [data-countdown]")) return "mtu-promo";
        if (el.matches('div[style*="--delay"]')) return value ? undefined : "mtu-promo";
        // Only the known reassurance. Any other notice, such as prices not being guaranteed, stays.
        if (el.matches('[data-checkout-boundary] ~ div')) return /^(?:no se te cobrará hasta que revises|you (?:won.t|will not) be charged until you review)/i.test(value) && !/[\d$€£%]/.test(value) ? "mtu-promo" : undefined;
        if (el.matches('[role="button"] > div > div + div')) return /^-?[\d.,]+ ?% (?:último|last|ends|termina)/i.test(value) ? "mtu-promo" : undefined;
        if (el.matches('[role="button"]')) return /tras aplicar promociones|after (?:applying )?promotions/i.test(value) ? "mtu-promo" : undefined;
      },
      // The button label depends on the minimum notice, which lives in the other column.
      dependencies(el) {
        const end = root.querySelector("[data-checkout-boundary]")?.parentElement;
        return !end || end.contains(el) ? [] : [root.querySelector(actions)];
      }
    };
  }
  mtu.catalog = {cart,cartCandidates,refreshHints,clearHints,floating,promotion,headerApp,route,language,kind,drawIcons,clearIcons,listing,group,homeCandidates};
})();
