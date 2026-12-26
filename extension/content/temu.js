(() => {
  "use strict";
  if (window !== window.top) return;
  // Desktop catalog. A route alone doesn't distinguish a purchase panel from
  // recommendations on an unavailable item. Never use product text as an ID.
  const {route,language,kind,listing,drawIcons,clearIcons,group} = mtu.catalog;
  const action = '[data-id="button"] > [role="button"]';
  const moduleSelector = '[data-id="module"]';
  const modal = 'dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"]';
  const quick = '#rightContent h1 > *,#rightContent a[href],#rightContent [role="button"],#rightContent button';
  // The seasonal artwork and timer share a wrapper above the SKU controls.
  const seasonalRow = '#rightContent div:has(> img[data-cui-image][aria-hidden="true"], > div:only-child > img[data-cui-image][aria-hidden="true"]):has([role="timer"])';
  const banner = [
    seasonalRow,
    '#rightContent [style*="--activity-banner-layer-color"] > div',
    '#rightContent [style*="--activity-border-color"] > div',
    '#rightContent :is(div,section,header):has(> [role="button"]:only-child)',
    '#rightContent :is(div,section,header):has(> [data-type="700"])',
    '#rightContent :is(div,section,header,aside,a):has(+ * #selectCount)',
    '#rightContent :is(div,section,header,aside,a):has(+ #selectCount)',
    '#rightContent :is(div,section,header,aside,a)[style*="background"]',
    '#rightContent [role="button"]',
    '#rightContent [data-type="700"]',
    '#rightContent [aria-label*="temporada" i]',
    '#rightContent img[alt*="temporada" i]'
  ].join(",");
  const navTrigger = '#mainHeader [role="navigation"] :is(a[href],button,[role="button"],[role="link"],[tabindex="0"])';
  const trail = 'nav[aria-label]:has(> ol > li > [aria-current="page"])';
  function headerRole(el) {
    if (!el.matches(navTrigger) ||
        el.closest('#searchBar,form,[role="menu"],[role="listbox"],[role="menuitem"],[popover],a[href*="cart"]') ||
        el.querySelector('input,select,button,a[href],[role="button"],[role="menu"],[role="listbox"],[role="dialog"],[aria-live],[tabindex="0"]')) return;
    for (const value of [text(el),el.getAttribute("aria-label")?.trim() || ""]) {
      if (/^(?:(?:hola|hello|hi)\b.{0,90})?(?:iniciar sesión.{0,20}pedidos y cuenta|sign in.{0,20}orders? (?:&|and) account|pedidos y cuenta|orders? (?:&|and) account|cuenta y pedidos|my account|mi cuenta)$/iu.test(value)) return "mx-nav-account";
      if (/^(?:ayuda|centro de ayuda|help|support|customer service)$/iu.test(value)) return "mx-nav-help";
      if (/^(?:español|english|français|deutsch|italiano|português|idioma|language|cambiar idioma|change language)(?:\s*\([^)]+\))?$/iu.test(value)) return "mx-nav-language";
    }
  }
  const guaranteeBlock = '#rightContent div:has(> [role="button"][aria-label] > h2)';
  const securityTrigger = '#rightContent :is(a[href],button,[role="button"],[data-aria-enter="1"])';
  function trustRow(el) {
    if (el.closest('#goods_price,[data-id="button"],#selectCount,[role="radiogroup"]')) return false;
    if (el.matches(securityTrigger) &&
        /^(?:pagosseguros[·•.]?privacidadsegura|safepayments[·•.]?secureprivacy)$/iu.test(text(el).replace(/\s/g,""))) {
      return !el.querySelector('a,button,input,form,select,[role="button"],[role="alert"],[aria-live],#selectCount');
    }
    if (!el.matches(guaranteeBlock) || el.childElementCount!==2 ||
        el.querySelector('a,button,input,form,select,textarea,[role="alert"],[role="radio"],#selectCount')) return false;
    const [heading,carousel]=el.children;
    const name=/^(?:garantía de pedidos|order guarantee)$/iu;
    if (!name.test(heading.getAttribute("aria-label")) || !name.test(text(heading)) ||
        !carousel.matches('[role="button"][data-aria-enter="1"]')) return false;
    const track=carousel.querySelector('[role="region"] [aria-live="polite"][id]');
    return !!track?.querySelector('ul[role="presentation"] > li [translate="no"] > span[data-type="0"]') &&
      [...carousel.querySelectorAll('[role="button"][aria-controls]')].some(b=>b.getAttribute("aria-controls")===track.id);
  }
  const detailPhoto = '#leftContent #goodsDetail > div > div:has(> [role="button"][data-index] img[data-index])';
  const galleryPhotos = 'ol li[data-index] img,[role="radiogroup"] [role="radio"][data-index] img';
  function photoKey(img) {
    // Prefer the real lazy source over the shared loading placeholder.
    const src = img.getAttribute("data-src") || img.getAttribute("src") || "";
    return src.startsWith(location.protocol+"//") ? src.split(/[?#]/,1)[0] : "";
  }
  function repeatedPhoto(row,left) {
    if (row.childElementCount!==1 || text(row) ||
        row.querySelector('video,a,button,input,select,form,[role="alert"],[aria-live]') ||
        row.querySelectorAll('[role="button"]').length!==1) return false;
    const img=single(row,"img");
    if (!img || img.dataset.index!==row.firstElementChild.dataset.index) return false;
    const key=photoKey(img);
    return key && [...left.querySelectorAll(galleryPhotos)].some(source=>
      !source.closest("#goodsDetail,#reviewContent,#rightContent,#goodsRecommend") && photoKey(source)===key);
  }
  const store = 'a[href*="/mall.html"]';
  // Rows next to the seller. A ranking badge may be a button or plain text.
  const sellerRow = '#rightContent > div:has('+store+') > div:not(:has('+store+'))';
  const card = '#leftContent > div:has(~ #goodsDetail):has(img[alt]:not([alt=""]))';
  // Conditions a buyer needs. A strip that mentions any of them stays readable.
  const terms = /[$€£¥%\d]|mínimo|minimum|mindest|minimo|envío|entrega|shipping|delivery|carrito|\bcart\b|pagar|checkout|agotado|sold out|stock|disponible|available|cupón|coupon|preventa|pre-?order/i;
  const candidate = [
    card, sellerRow, '#rightContent '+store+' [role="button"]',
    mtu.catalog.homeCandidates, mtu.catalog.cartCandidates,
    detailPhoto,
    '#reviewContent', '#goodsDetail', guaranteeBlock, securityTrigger,
    navTrigger, trail, 'div:has(> nav[aria-label]:only-child)',
    quick, banner, '#rightContent div:has(#selectCount)',
    mtu.catalog.floating, group, '[data-type="saleTips"]', '[data-id="module"]',
    '#leftContent [role="button"]', '#leftContent button', '#rightContent > div:has([data-splide])',
    '#rightContent', '#leftContent > div:has(> div > [role="radiogroup"])',
    '#rightContent > div[style*="max-height"]',
    '#rightContent [role="button"][aria-label^="#"]',
    '#mainHeader [role="region"] > div > div:has(> [role="button"])',
    '#rightContent h1', '#goods_price', '#goods_price > [translate="no"]',
    '#rightContent [data-id="module"] [role="button"]',
    '#rightContent [data-id="button"] > [role="button"]',
    '#rightContent [style*="--activity-banner-layer-color"]',
    '#rightContent div:has(+ '+store+')',
    '#goodsRecommend'
  ].join(",");
  const text = node => (node?.textContent || "").replace(/\s+/g," ").trim();
  function single(parent,selector) {
    const choices = parent.querySelectorAll(selector);
    return choices.length === 1 ? choices[0] : null;
  }
  // Keep the store's full text and accessible label. Only the visual line
  // clamp is toggled. The control is removed on restore or node replacement.
  let disclosure;
  function cleanup() {
    disclosure?.button.remove();
    disclosure = null;
  }
  function titleControl(title, words) {
    const label = title.querySelector(':scope > span[aria-label]');
    if (!label || label.querySelector('a,button,[role],[tabindex]') ||
        label.textContent.length < 65 || title.closest('a,button,[role="button"]')) {
      cleanup();
      return;
    }
    if (disclosure?.label===label && disclosure.button.parentNode===title &&
        disclosure.source===label.textContent) return;
    cleanup();
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("data-mtu-title-toggle","");
    const set = open => {
      button.setAttribute("aria-expanded",String(open));
      button.textContent = words[open ? 1 : 0];
    };
    set(false);
    button.addEventListener("click", e => {
      e.stopPropagation();
      set(button.getAttribute("aria-expanded")!=="true");
    });
    title.append(button);
    disclosure = {label,button,source:label.textContent};
    if (label.scrollHeight <= label.clientHeight + 1) button.hidden = true;
  }

  const sections = {
    reviewContent: {
      attr:"data-mtu-reviews",
      matches(head) {
        const rating = head.querySelector(':scope > div > [role="link"][aria-label] > div[aria-hidden="true"] > div');
        return rating?.children.length===5 && [...rating.children].every(star=>star.querySelector("svg"));
      },
      labels: {
        es:["Ver reseñas","Ocultar reseñas"], en:["Show reviews","Hide reviews"],
        fr:["Voir les avis","Masquer les avis"], de:["Rezensionen anzeigen","Rezensionen ausblenden"],
        pt:["Ver avaliações","Ocultar avaliações"], it:["Mostra recensioni","Nascondi recensioni"]
      }
    },
    goodsDetail: {
      attr:"data-mtu-product-details",
      matches(head) {
        return head.closest("#leftContent") && head.firstElementChild?.matches("div,h2,h3") &&
          text(head.firstElementChild) && head.querySelector('[role="button"][aria-haspopup="dialog"],[role="button"][aria-label]');
      },
      labels: {
        es:["Ver detalles","Ocultar detalles"], en:["Show details","Hide details"],
        fr:["Voir les détails","Masquer les détails"], de:["Details anzeigen","Details ausblenden"],
        pt:["Ver detalhes","Ocultar detalhes"], it:["Mostra dettagli","Nascondi dettagli"]
      }
    }
  };
  function clearSection(section) {
    section.button?.remove();
    section.button = section.panel = null;
  }
  function sectionControl(root,id,section) {
    const panel = root.querySelector("#"+id);
    const head = panel?.firstElementChild;
    if (!head?.matches("div:not([role],[tabindex])") ||
        !head.nextElementSibling || !section.matches(head) ||
        panel.closest('dialog,[role="dialog"],#goodsRecommend') ||
        panel.querySelector('#selectCount,[data-id="button"],[role="alert"],form')) {
      clearSection(section);
      return;
    }
    if (section.button?.parentNode===head) return;
    const open = (section.panel===panel && section.button.getAttribute("aria-expanded")==="true") ||
      (panel.contains(document.activeElement) && !head.contains(document.activeElement));
    clearSection(section);
    const labels = section.labels;
    const strings = labels[document.documentElement.lang.toLowerCase().split("-")[0]] || labels.en;
    const button = document.createElement("button");
    button.type="button";
    button.setAttribute(section.attr,"");
    const setOpen=value=>{
      button.setAttribute("aria-expanded",String(value));
      button.textContent=strings[Number(value)];
    };
    setOpen(open);
    button.addEventListener("click",event=>{
      event.stopPropagation();
      setOpen(button.getAttribute("aria-expanded")!=="true");
    });
    head.append(button);
    section.panel=panel;
    section.button=button;
  }

  function gallery(el) {
    const group = el.querySelector(':scope > div > [role="radiogroup"]');
    const frame = el.querySelector(':scope > div[style*="direction"] ol > li[data-index]');
    return group && frame && group.childElementCount>=2 && group.childElementCount<=10 &&
      [...group.children].every(n=>n.matches('[role="radio"][data-index][aria-checked]') &&
        n.querySelector("img") && !n.querySelector("video,button,a"));
  }
  let details;
  function removeDetails() {
    details?.remove();
    details = null;
  }
  function priceDetails(price) {
    const first = price.querySelector(':scope > :is([data-mtu-part="mx-detail"],[data-mtu-part="mx-deadline"],[data-mtu-part="mx-timer"],[data-mtu-part="mx-discount"])');
    const primary = price.querySelector(':scope > [data-mtu-part="mx-price"]');
    if (!first || !primary) {
      removeDetails();
      return;
    }
    if (details?.parentNode===price) {
      if (primary.nextElementSibling!==details) primary.after(details);
      return;
    }
    removeDetails();
    const labels = {
      es:"Precio y disponibilidad",en:"Price and availability",fr:"Prix et disponibilité",
      it:"Prezzo e disponibilità",de:"Preis und Verfügbarkeit",pt:"Preço e disponibilidade"
    };
    const toggle = document.createElement("button");
    toggle.type="button";
    toggle.dataset.mtuDetails="";
    toggle.textContent=labels[document.documentElement.lang.toLowerCase().split("-")[0]] || labels.en;
    toggle.setAttribute("aria-expanded",String(price.contains(document.activeElement)));
    toggle.addEventListener("click",event=>{
      event.stopPropagation();
      toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true"));
    });
    primary.after(toggle);
    details=toggle;
  }
  // Percentages, deadlines and urgency, in the supported languages. Text is a
  // slogan only when nothing else is left: unknown wording may be a condition,
  // a tax, a stock limit or a payment method, so it always stays visible.
  const urgency = new RegExp("(?<![\\d.,])[-–]?\\s*\\d{1,3}\\s*%|(?<![\\p{L}\\d])(?:"+[
    "off|dto|(?:de |di )?(?:descuento|desconto|sconto|réduction|remise)|discount|rabatt",
    "(?:los |the |les |die |gli |os )?(?:últim[oa]s?|ultim[oiae]|last|derni(?:er|ère)s?|letzte[rn]?)(?: \\d{1,2})? (?:días?|dias?|horas?|days?|hours?|jours?|heures?|tage?n?|stunden?|giorn[oi]|ore)",
    "(?:por )?tiempo limitado|(?:for a )?limited time(?: only| offer)?|(?:por )?tempo limitado|(?:a )?tempo limitato|durée limitée",
    "(?:solo|sólo|só|only|nur|seulement) (?:hoy|today|hoje|oggi|heute|aujourd'hui)|(?:hoy|today|hoje|oggi) (?:solo|only)",
    "ahora|now|jetzt|maintenant|agora|adesso|hoy|today|heute|hoje|oggi|oferta(?: relámpago)?|deal|flash sale|sale"
  ].join("|")+")(?![\\p{L}\\d])","giu");
  const onlySlogan = value => !/[\p{L}\d]/u.test(value.replace(urgency," "));
  const discount = /^(?:[-–]\s*\d{1,3}\s*%|\d{1,3}\s*%\s*(?:off|dto|discount|rabatt|(?:de |di )?(?:descuento|desconto|sconto|réduction|remise))(?!\p{L}))/iu;
  function secondaryPrice(el) {
    if (el.querySelector('a,input,button,select,[role="alert"],[aria-live],[data-type="700"]')) return false;
    const label = (el.getAttribute("aria-label") ||
      text(el.querySelector(':scope > span:not([aria-hidden]):not([data-type])')) || text(el))
      .replace(/[\u200b-\u200f]/g,"").trim();
    if (/^(?:MX\$|\$|€|£|R\$)?\s*[\d.,]+\s*(?:antes de las promociones|before promotions)$/i.test(label)) return true;
    // A discount folds alone or with any known deadline, never with a condition.
    if (discount.test(label) && onlySlogan(label)) return true;
    if (/^(?:MX\$|US\$|R\$|\$|€|£)\s*[\d.,]+\s*(?:de dto\.?|de descuento|off)$/i.test(label)) return true;
    if (/^[1-9]\d*\s*(?:disponible(?:s|\(s\))?|available|in stock)$/i.test(label)) return true;
    if (/^(?:Precio más bajo entre artículos similares de Temu|Lowest price among similar items on Temu)$/i.test(label)) return true;
    // A standalone reference is only collapsible next to the percentage and
    // after a recognized primary amount. Never collapse a range or qualifier.
    return /^(?:MX\$|\$|€|£)?\s*[\d.,]+$/.test(label) &&
      !el.matches('[role],[tabindex]') && !!el.nextElementSibling &&
      /^\d{1,3}\s*% OFF/i.test(text(el.nextElementSibling)) &&
      (!!el.querySelector('s,del,[style*="line-through"],[data-type="marketPrice"]') ||
       /antes de las promociones|before promotions/i.test(text(el.previousElementSibling?.matches("[data-mtu-details]") ?
         el.previousElementSibling.previousElementSibling : el.previousElementSibling)));
  }
  function campaign(el,box) {
    // Every slide must be a known general benefit. Free shipping must also have
    // its own row below. Anything else keeps its text, without the campaign colors.
    const slides = [...el.querySelectorAll('[data-splide] li')].map(n=>text(n).replace(/[\u200b-\u200f]/g,""));
    if (!slides.length || el.querySelector('a,button,input,select,form,[role="alert"],[role="link"],[onclick],img:not([alt=""])')) return false;
    const shipping = /^(?:envío gratis|free shipping)$/i;
    // A shipping threshold is redundant only if the delivery module states the
    // same amounts. Compare numbers, so the wording around them can change.
    const amounts = value => (value.match(/(?:[$€£]|MXN|USD|EUR)\s*\d[\d.,]*/g) || []).map(n=>n.replace(/[^\d.,]/g,"").replace(/[.,]0{1,2}$/,"").replace(/[.,]$/,""));
    const delivery = box.querySelector(moduleSelector);
    const stated = new Set(delivery?.checkVisibility() ? amounts(text(delivery)) : []);
    const repeated = value => /^(?:envío gratis|free shipping)\b/i.test(value) &&
      !/cupón|coupon|código|code/i.test(value) && amounts(value).length>0 && amounts(value).every(n=>stated.has(n));
    if (!slides.every(value=>shipping.test(value) || repeated(value) ||
        /^(?:(?:MX\$|US\$|\$|€|£)\s*[\d.,]+\s*(?:de crédito por retraso|credit for delay)|devoluciones gratis|free returns|sin impuesto de importación|no import charges)$/i.test(value))) return false;
    return !slides.some(value=>shipping.test(value)) || [...box.querySelectorAll('[data-id="module"] [role="button"][aria-label]')].some(n =>
      /^(?:envío gratis|free shipping)(?: (?:para|en|de|for|on|from|by) (?:este|esta|this) (?:artículo|producto|vendedor|tienda|item|product|seller|store))?$/i.test(n.getAttribute("aria-label")) &&
      n.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}));
  }
  function saleBadge(el) {
    const seller = el.nextElementSibling;
    return seller?.matches(store+'[aria-label]') &&
      el.childElementCount===2 && el.firstElementChild.matches("span:only-of-type") &&
      el.lastElementChild.matches('div[aria-hidden="true"]:empty') &&
      !el.querySelector("a,button,[tabindex],[role],[title],[aria-label],[onclick]") &&
      !el.matches("[tabindex],[role],[title],[aria-label],[onclick]") &&
      /^[\d.,]+[KM]?\+?\s*(ventas|sold)$/i.test(text(el));
  }
  // Inspect the complete promotional strip, not just the text of the clock.
  // The title may be split between tags or exist only in the artwork.
  const saleName = /ofertarelámpago|ventaflash|liquidación|flashsale|lightningdeal|clearance|venteflash|blitzangebot|offertalampo|ofertarelâmpago|ofertadetemporada|granventa|seasonal(?:sale|offer)|offresaisonnière|saisonangebot|offertastagionale|ofertasazonal/iu;
  const ends = /terminaen|endsin|findans|endetin|terminatra|acabaem/iu;
  const compact = value => value.normalize("NFKC").replace(/[\s\u200b-\u200f\uFEFF|·•›»→!¡]/gu,"");
  function seasonal(node) {
    if (!node.matches(banner) || node.closest('#goods_price,h1,[data-id="button"],[role="radio"]') ||
        node.matches('#selectCount,[data-id="module"],input,select') ||
        node.querySelector('#selectCount,h1,input,select,textarea,form,[role="radio"],[role="combobox"],[role="alert"],[data-id="button"],[data-id="module"]')) return false;
    const phrase = compact(node.textContent);
    const labels = [node,...node.querySelectorAll('[aria-label],img[alt],[title]')]
      .map(n=>compact([n.getAttribute("aria-label"),n.getAttribute("alt"),n.getAttribute("title")].join(" "))).join("");
    // Any campaign with its own clock and artwork counts, whatever its name.
    const clock = node.matches(seasonalRow) || (node.childElementCount===1 && node.firstElementChild.matches(seasonalRow));
    const named = clock || saleName.test(phrase) || saleName.test(labels);
    if (!named) {
      if (!ends.test(phrase+labels)) return false;
      const nearOptions = node.parentElement?.querySelector("#selectCount") &&
        (node.parentElement.style.getPropertyValue("--activity-banner-layer-color") ||
         node.nextElementSibling?.querySelector("#selectCount") ||
         node.nextElementSibling?.id==="selectCount");
      if (!nearOptions) return false;
    }
    // Reject mixed notices, including minimums, shipping and action labels.
    const all=phrase+labels;
    if (/[$€£¥%]|mínimo|minimum|envío|entrega|shipping|delivery|carrito|addtocart|pagar|checkout|agotado|stock|disponible|available|preventa|pre-?order|cupón|coupon/i.test(all)) return false;
    // The visual clock is followed by a separate accessible end date.
    // Accept only that extra text, never an arbitrary notice or control.
    // The background and padding can live one level above the timed row.
    const framed = node.matches('div[style*="background"]:not([role],[tabindex],[contenteditable])') &&
      node.childElementCount === 1 && node.firstElementChild.matches(seasonalRow) &&
      text(node) === text(node.firstElementChild);
    // Temu sometimes makes the entire countdown clickable. Only that row
    // may be a button, never a control nested inside it.
    const row = framed ? node.firstElementChild : node;
    if (row.matches(seasonalRow) && named &&
        (!framed || !row.matches('[role],[tabindex],[contenteditable]') ||
          row.matches('div[role="button"][tabindex="0"]:not([contenteditable])')) &&
        !row.querySelector('button,a,[role="button"],[tabindex],[contenteditable]') &&
        phrase.length<120 && /(?:\d{1,3}:){2,3}\d{2}/.test(phrase)) return true;
    const rest = phrase.replace(saleName,"").replace(ends,"")
      .replace(/días?|days?|horas?|hours?|minutos?|minutes?|min|segundos?|seconds?|seg|[\d:.,+\-–dhms]/giu,"");
    return !rest || (named && ends.test(phrase) && !!node.querySelector('[data-type="700"]'));
  }

  function hintRole(node,title,price) {
    if (!node.matches(quick) || node.closest('[data-id="module"],[data-id="button"],#goods_price') ||
        !(node.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING) ||
        node.querySelector('input,button,select,a,[role="button"]:not([style*="--mall-tag"]),[role="alert"],[role="radio"]')) return;
    const value = (text(node) || node.getAttribute("aria-label") || "").replace(/[\u200b-\u200f]/g,"").trim();
    if ((title.contains(node) || node.matches('[role="button"],a,button')) && /^(?:[^:\d]{1,40}\s[-–·]\s)?(?:entrega más rápida|fastest delivery)\s*:\s*[\d\s–-]+(?:días? hábil(?:es)?|business days?)$/i.test(value)) return "mx-fast";
    if (!title.contains(node) && /^(?:vendido por|sold by)\s+.{1,100}$/i.test(value) &&
        !/ventas|reseñas|reviews|rating|estrellas|[★⭐$]/i.test(value)) return "mx-seller";
  }

  const purchaseControl = 'button,[role="button"]';
  // Adding and buying are different actions. A plain "Buy now" always stays.
  const intents = {
    add:"(?:añadir|agregar) al carrito|add to cart|ajouter au panier|in den warenkorb|adicionar ao carrinho|aggiungi al carrello",
    buy:"comprar ahora|buy now|acheter maintenant|jetzt kaufen|comprar agora|acquista ora"
  };
  const intent = (value,exact) => Object.keys(intents).find(key =>
    new RegExp(exact ? "^(?:"+intents[key]+")$" : intents[key],"i").test(value));
  const unmarked = value => value.replace(/^[¡!\s]+|[!.\s]+$/g,"");
  const plainAction = node => intent(unmarked(text(node) || node.getAttribute("aria-label")?.trim() || ""),true);
  function actionTexts(node) {
    const walk = document.createTreeWalker(node,NodeFilter.SHOW_TEXT), found = [];
    while (walk.nextNode()) {
      const value = walk.currentNode.data.replace(/[\u200b-\u200f]/g,"").trim();
      if (value) found.push(value.toLowerCase());
    }
    return found;
  }
  // The first visible line of an action, without any subtitle below it.
  const actionLabel = node => actionTexts(node)[0] || "";
  // A coupon, a minimum, a bundle or an amount not shown in the price makes it
  // a different offer, even when the action has the same name.
  const ownTerms = /cupón|suscri|mínimo|primer pedido|preventa|coupon|subscription|minimum|first order|pre-?order|artículos|items|piezas?|pieces?|quedan?\b|\bleft\b|unidades|units|paquete|bundle/i;
  const switchedOff = node => node.tabIndex<0 || node.matches(':disabled,[disabled],[aria-disabled="true"]');
  // "Now -6%! Buy now!": the action wrapped in a slogan. Every line must be the
  // action, known urgency or a delivery time, which the delivery module repeats.
  // The button stays: styles.css shows only the name of its action.
  const buying = new RegExp(intents.buy,"gi");
  const eta = /^(?:la |the )?(?:entrega|fastest delivery|delivery|livraison|lieferung|consegna)(?!\p{L})/iu;
  const estimate = line => eta.test(line) && /\d/.test(line) && !/[$€£%]|mínim|minim|mindest/i.test(line);
  const slogan = node => intent(text(node))==="buy" && !plainAction(node) && !ownTerms.test(text(node)) &&
    actionTexts(node).every(line => onlySlogan(line.replace(buying," ")) || estimate(line));
  function duplicateAction(node,box,controls) {
    if (!node.matches(purchaseControl) || node.contains(document.activeElement) ||
        node.querySelector('input,select,button,a,[role="button"],[role="alert"],[aria-live]')) return false;
    const value = text(node).replace(/[\u200b-\u200f]/g,"");
    // Urgent wording around the same cart action, such as "Now -59%! Add to cart!".
    const goal = /^(?:¡?agrega ya\b|¡?añade ya\b|add now\b)/i.test(value) ? "add" : intent(value);
    const native = node.matches(action);
    // Outside the native action wrapper, only an identical or an urgent label.
    if (ownTerms.test(value) || node.closest(moduleSelector) ||
        !(native || (goal && (plainAction(node) || /último día|last day|\d ?%/i.test(value))))) return false;
    const shown = text(box.querySelector("#goods_price"));
    if ((value.match(/[$€£]\s*\d[\d.,]*\d/g) || []).some(n=>!shown.includes(n.replace(/^[$€£]\s*/,"")))) return false;
    const label = native && actionLabel(node);
    return controls.some(other => {
      // In an unknown language, two native actions with one name are the same.
      const same = (goal ? plainAction(other)===goal : label && other.matches(action) && actionLabel(other)===label && !ownTerms.test(text(other)));
      if (!same || other===node || !box.contains(other) || other.contains(node) ||
          !(other.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) ||
          (switchedOff(other) && !switchedOff(node)) || other.closest(moduleSelector) ||
          other.closest('[inert],[hidden],[aria-hidden="true"],dialog,[role="dialog"],#goodsRecommend') ||
          !other.checkVisibility({checkVisibilityCSS:true,checkOpacity:true}) ||
          (getComputedStyle(other).pointerEvents==="none" && !switchedOff(node))) return false;
      const rect=other.getBoundingClientRect();
      return rect.width>0 && rect.height>0;
    });
  }
  const sensitive = 'iframe,input[type="password"],input[type="email"],input[type="tel"],input[autocomplete="street-address"],input[autocomplete="cc-number"]';
  // Dialogs already closed here, or opened by the person.
  const settled = new WeakSet();
  // Close an unrequested promotional dialog with its own close control, so the
  // store releases focus and scrolling itself. Never one opened by the person.
  function dismiss(dialog) {
    // The browser forgets a click after a few seconds. The dialog must not.
    if (navigator.userActivation?.isActive) settled.add(dialog);
    if (settled.has(dialog) ||
        dialog.querySelector(sensitive+',input,select,textarea,form,[role="radio"],[role="alert"],#selectCount')) return;
    const value = text(dialog);
    if (!/ruleta|gira y gana|spin (?:to win|the wheel)|premio|prize|cupón|cupones|coupon|regalo gratis|free gift|oferta relámpago|flash sale|lightning deal|(?:descarga|abre)r? la app|(?:download|get|open) the app|notificaciones|notifications|no te vayas|(?:hasta|up to) \d+ ?%/i.test(value) ||
        /contraseña|password|iniciar sesión|inicia sesión|sign in|log in|dirección|address|pago|payment|cookie|privacidad|privacy|captcha|verifica|verify|error|talla|tu carrito|your cart|eliminar|delete|edad|age\b/i.test(value)) return;
    const close = [...dialog.querySelectorAll('button,[role="button"]')].filter(n=>
      /^(?:cerrar|close|fermer|schließen|fechar|chiudi)$/i.test(n.getAttribute("aria-label")?.trim() || ""));
    if (close.length!==1) return;
    settled.add(dialog);
    close[0].click();
  }
  function detect(mount) {
    const type = route();
    if (!type) return null;
    const dialogs = [...document.querySelectorAll(modal)].filter(el=>el.getClientRects().length);
    if (type!=="cart") for (const dialog of dialogs) dismiss(dialog);
    // Search results nest a second main landmark. Use the outer one, if unique.
    const mains = [...mount.querySelectorAll('[role="main"]')].filter(n=>!n.parentElement.closest('[role="main"]'));
    const root = mains.length===1 ? mains[0] : null;
    if (!root || root.querySelector('input[type="password"],input[autocomplete="street-address"],input[autocomplete="cc-number"]') ||
        root.closest('[inert],[aria-hidden="true"]') ||
        dialogs.some(el=>el.isConnected && el.querySelector(sensitive))) return null;
    const header = mount.querySelector('#mainHeader [role="region"]:has(+ [role="navigation"])');
    const words = language();
    const identity = location.pathname+"|"+document.documentElement.lang;
    if (type === "cart") {
      return root.querySelector("#sc_rec_title,[data-checkout-boundary]") ?
        mtu.catalog.cart(root,mount.querySelector("#mainHeader"),identity) : null;
    }
    if (type !== "product") {
      if (root.querySelector("#rightContent,#goods_price") ||
          (type==="home" && !root.querySelector("#home_recommend_list"))) return null;
      const page = listing(root,header,identity,words);
      return {...page,
        header:mount.querySelector("#mainHeader"),
        cleanup() { mtu.catalog.clearHints(); },
        decorate(changed) { mtu.catalog.refreshHints(changed,root,this.header); },
        role(el) {
          if (this.header?.contains(el) && !mtu.catalog.headerApp(el,header,words)) return headerRole(el);
          return page.role(el);
        }
      };
    }
    const box = single(root,"#rightContent");
    if (!box || !root.querySelector("#leftContent") || !root.querySelector('#leftContent [role="radiogroup"],#leftContent ol [data-index],[id^="splide"][id$="-track"]')) return null;
    const title = single(box,"h1");
    const price = single(box,"#goods_price");
    const actions = [...box.querySelectorAll(action)].filter(n=>!n.closest('[hidden],[aria-hidden="true"],dialog,[role="dialog"]'));
    const buy = actions.find(n=>n.tabIndex===0) || actions[0];
    if (!title || !price || !buy || !box.querySelector("#selectCount") ||
        !box.querySelector(moduleSelector) || !price.querySelector('[translate="no"]')) return null;

    const left = root.querySelector("#leftContent");
    const controls = [...box.querySelectorAll(purchaseControl)].filter(el =>
      !el.closest('dialog,[role="dialog"],[role="group"][data-tooltip],#goodsRecommend') &&
      !el.matches('[data-mtu-details],[data-mtu-title-toggle]') &&
      (el.matches(action) || plainAction(el) || /^(?:¡?(?:agrega|añade) ya|add now)/i.test(text(el))));
    return {
      root, header:mount.querySelector("#mainHeader"), identity, controls, cleanup() { cleanup(); Object.values(sections).forEach(clearSection); removeDetails(); clearIcons(); mtu.catalog.clearHints(); },
      decorate(changed,full) {
        for (const [id,section] of Object.entries(sections)) {
          if (full || (section.panel && !section.panel.isConnected) || [...changed].some(el=>el.id===id || section.panel===el)) {
            try { sectionControl(root,id,section); } catch { clearSection(section); }
          }
        }
        if (full || changed.has(price)) priceDetails(price);
        if (full || changed.has(title)) {
          try { titleControl(title,words); } catch { cleanup(); }
        }
        mtu.catalog.refreshHints(changed,box,this.header);
        if (full || [...changed].some(el=>el.matches(moduleSelector))) drawIcons(box,words);
      },
      role(el) {
        if (mtu.catalog.headerApp(el,header,words)) return "mx-app";
        if (this.header?.contains(el)) return headerRole(el);
        const nav = el.matches(trail) ? el : el.matches("div") && el.firstElementChild;
        if (nav && nav.matches(trail) && (nav===el || (el.childElementCount===1 && text(el)===text(nav))) &&
            /^(ruta de navegación|breadcrumbs?)$/iu.test(nav.getAttribute("aria-label").trim()) &&
            nav.querySelector(":scope > ol > li > a[href]") && nav.children.length===1 &&
            !el.querySelector('input,button,select,form,[role="button"],[role="alert"],[aria-live]')) return "mx-campaign";
        if (mtu.catalog.promotion(el,words)) return "mtu-promo";
        if (left.contains(el) && el.matches('[role="button"],button') &&
            /^(?:Todas las reseñas son de compras verificadas|All reviews are from verified purchases)[.!]?$/i.test(text(el)) &&
            !el.querySelector('a,button,input,[role="alert"]')) return "mx-campaign";
        // The merchant stays one click away in the summary.
        if (el.matches(card) && box.querySelector(store) &&
            (el.matches('[role="button"]') || el.querySelector(store)) &&
            !el.querySelector('#rightContent,#reviewContent,#selectCount,[role="radiogroup"],ol,video,input,form,[role="alert"]')) return "mtu-promo";
        if (el.matches(detailPhoto) && repeatedPhoto(el,left)) return "mx-repeat-photo";
        if (el.parentElement===left && gallery(el)) return "mx-gallery";
        if (el.id==="goodsRecommend" && el.parentElement===root && !box.contains(el)) return "similar";
        if (!box.contains(el)) return;
        if (el===box) return "mx-panel";
        if (el.matches('[role="button"][style*="--mall-tag"]') && el.closest(store)) return "mtu-promo";
        if (el.matches('[role="button"][data-contrast-skip="true"]:has(> img[aria-hidden="true"]:first-child)') &&
            !el.closest('#goods_price,h1,[data-id]') && !el.querySelector('a,button,input,[role="button"],[role="alert"]') &&
            el.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING) return terms.test(text(el)) ? "mtu-flat" : "mtu-promo";
        // Only the nearest shared row, never the whole options panel.
        if (el.matches("div:has(#selectCount)") && !el.style.getPropertyValue("--activity-banner-layer-color")) {
          const qty = el.querySelector("#selectCount");
          const branch = [...el.children].find(child=>child.contains(qty));
          if (branch !== qty && el.childElementCount <= 4 && !el.querySelector('h1,#goods_price,[data-id="module"],[role="radiogroup"]') &&
              [...el.querySelectorAll(purchaseControl)].some(btn=>!branch.contains(btn) && (plainAction(btn) || btn.matches(action)))) {
            return "mx-sku-row";
          }
        }
        if (trustRow(el)) return "mx-campaign";
        if (seasonal(el)) return "mx-season";
        if (duplicateAction(el,box,controls)) return "mx-extra-buy";
        const hint = hintRole(el,title,price);
        if (hint) return hint;
        // Badges before the product name. Their wording varies, their place does not.
        if (el.parentElement===title && el.matches('[role="button"]') && !el.querySelector('input,button,select,a,[role="alert"]')) {
          const duty = /importación|import (?:tax|charge|dut)/i;
          if (/^(?:almacén local|local warehouse)$/i.test(text(el).replace(/[\u200b-\u200f]/g,"").trim())) return "mtu-promo";
          return duty.test(text(el)) && !/\d/.test(text(el)) && duty.test(text(box.querySelector(moduleSelector))) ? "mtu-promo" : "mtu-chip";
        }
        if (el.matches(moduleSelector)) return "mtu-icons";
        if (el.parentElement===box && el.querySelector("[data-splide]") && !el.querySelector('#goods_price,h1,#selectCount,[data-id]')) {
          return campaign(el,box) ? "mx-campaign" : "mtu-flat";
        }
        if (el.matches('[role="button"][aria-label^="#"]') &&
            /^#\s*\d+\s*\p{L}/u.test(el.getAttribute("aria-label")) &&
            el.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING &&
            !el.querySelector('a,button,input,[role="alert"]') && !/cupón|mínimo|envío|entrega|coupon|shipping|delivery/i.test(text(el))) return "mx-campaign";
        if (el.matches(sellerRow) && el.compareDocumentPosition(price) & Node.DOCUMENT_POSITION_FOLLOWING &&
            !el.querySelector('h1,a,button,input,select,form,[role="alert"],[role="radio"],[role="button"]:not([aria-expanded])')) {
          // The number or the wording proves a ranking. A similar shape alone may
          // announce stock or returns: it keeps its text and loses the color.
          const value = text(el), badge = el.querySelector('span[style*="background-color"] > div > img[alt=""]');
          const ranking = /^#\s*\d+\s*\p{L}/u.test(value) || badge && /más vendid|mejor (?:calificad|valorad)|best[- ]?sell|top[- ]rated|meilleure (?:vente|note)|bestbewertet|mais vendid|più vendut/i.test(value);
          if (ranking && !/cupón|mínimo|envío|entrega|coupon|minimum|shipping|delivery|agotad|sold out|stock|disponible|available|preventa|pre-?order|devoluci|return|\bquedan?\b|\bleft\b|[$€£]/i.test(value)) return "mx-campaign";
          if (badge) return "mtu-flat";
        }
        if (el===title) return "mx-title";
        if (el===price) return "mx-price-row";
        if (el.matches(action) && el.tabIndex===0 && !el.matches('[aria-disabled="true"],[disabled],[aria-busy="true"]')) return slogan(el) ? "mx-buy-now" : "mx-buy";
        if (el.parentElement===price && el.matches('[translate="no"]')) {
          // The first accessible span is followed by visible pieces. Do not
          // concatenate, replace or compute any of the displayed amounts.
          const plain = text(el).replace(/[\u200b-\u200f]/g,"").trim();
          if (!el.querySelector('input,select,[role="alert"],[data-id="button"]')) {
            if (/^(?:último día|last day|dernier jour|letzter tag|ultimo giorno|último dia)$/i.test(plain)) return "mx-deadline";
            if (el.querySelector(':scope > [data-type="700"]') || el.dataset.type==="700") return "mx-timer";
          }
          if (secondaryPrice(el)) return "mx-detail";
          const accessible = text(el.querySelector(':scope > span:not([aria-hidden])'));
          const pieces = [...el.querySelectorAll(':scope > span[aria-hidden="true"][data-type="0"]')];
          const money = /[\p{Sc}]|\b(?:USD|EUR|GBP|CAD|BRL|MXN|PLN|CHF|AUD)\b/u;
          if (money.test(accessible) && /\d/.test(accessible) && !el.matches('[role="button"]') &&
              pieces.some(n=>money.test(text(n))) && !el.querySelector("s,del,[data-type='marketPrice']")) return "mx-price";
          if (/^\d{1,3}% OFF$/i.test(accessible) && !el.matches('[role],[tabindex]') &&
              !el.querySelector('button,a,[role],[tabindex]')) return "mx-discount";
          if (/disponible\(s\)|in stock|available/i.test(text(el))) return "mx-stock";
        }
        if (el.matches('[role="button"]') && el.closest(moduleSelector)) {
          const type = kind(el,words);
          if (type==="minimum") return "mx-minimum";
          if (type==="delivery" || type==="shipping") return "mx-shipping";
        }
        if (el.contains(box.querySelector("#selectCount")) && (el.style.getPropertyValue("--activity-banner-layer-color") ||
            (el.parentElement===box && !el.querySelector('h1,#goods_price,[data-id="module"],[style*="--activity-banner-layer-color"]')))) return "mx-options";
        if (saleBadge(el)) return "mx-sales";
      },
      dependencies(el,record) {
        if (left.contains(el) && !el.closest("#goodsDetail,#reviewContent,#rightContent") &&
            (record.type==="childList" || ["src","data-src","data-index","role","id"].includes(record.attributeName))) {
          return left.querySelectorAll(detailPhoto);
        }
        if (el.contains(box.querySelector("#selectCount")) && el!==box && box.contains(el)) {
          return [...controls,...el.children].filter(n=>n.matches(purchaseControl) || n.matches(banner));
        }
        if (box.contains(el) && !el.closest('#goods_price,h1,[data-id="module"]') &&
            (el===box || el.closest(purchaseControl) || controls.some(c=>el.contains(c)))) {
          return [...controls,...box.querySelectorAll(':scope > div:has([data-splide])')];
        }
        if (el===box || el.closest(moduleSelector)) return box.querySelectorAll(':scope > div:has([data-splide]),h1 > [role="button"]');
        if (el===price || price.contains(el)) return price.children;
        if (el.closest('[data-id="button"]')) return price.children;
        if (el.matches(store)) return [el.previousElementSibling];
        return [];
      },
      separate(node) {
        if (node.contains(document.activeElement) || node.contains(box) ||
            node.querySelector('h1,#goodsDetail,#selectCount,#goods_price,[data-id="module"],[role="alert"],[aria-modal="true"],form')) return false;
        return !!node.querySelector('a[href*="-g-"],a[href*="goods.html"]') &&
          !/valor mínimo del pedido|minimum order value|incentivized review|reseña incentivada/i.test(node.textContent);
      }
    };
  }
  const verifiedAdapter = {
    accepts:route,
    portals:'dialog,[role="dialog"],[aria-modal="true"]',
    candidate, attributes:["src","data-src","data-index","data-tag-text","data-tag-id","data-contrast-skip","aria-controls","data-aria-enter","aria-current","aria-busy","id","data-id","data-type","data-tooltip","translate"],
    mount:()=>route() ? document.getElementById("main_scale") || document.getElementById("main") || document.body : null,
    localAttribute:(key,el)=>["src","data-src","data-index","class","style","aria-label","aria-disabled","title","disabled"].includes(key) &&
      !el.matches(modal) && !el.closest('[role="dialog"],dialog'),
    localChange(r,el) {
      if (el.closest('[role="group"]') && !el.closest("#rightContent")) {
        return ![...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 &&
          (n.matches(modal) || n.querySelector(modal)));
      }
      return [...r.addedNodes,...r.removedNodes].every(n=>n.nodeType===Node.TEXT_NODE);
    },
    skip(r,el,page) {
      if (!page) return false;
      if (r.type==="childList" && [...r.addedNodes,...r.removedNodes].every(n=>n.matches?.("[data-mtu-icon],[data-mtu-reviews],[data-mtu-product-details],[data-mtu-title-toggle],[data-mtu-details],[data-mtu-glyph]"))) return true;
      return r.type==="characterData" && !!el.closest('#goods_price [data-type="700"]');
    },
    detect
  };
  const apply = mtu.start(verifiedAdapter);
  mtu.watch(apply, () => apply(false));
})();
