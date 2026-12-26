(() => {
  "use strict";
  const lab = document.getElementById("lab");
  const shop = document.getElementById("shop");
  const en = new URLSearchParams(location.search).get("lang") === "en";
  const t = (es,eng) => en ? eng : es;
  document.documentElement.lang = t("es-MX","en");
  document.title = "Make Temu Usable · "+t("Demostración local","Local demo");
  const svg = (body, size=22) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const cartIcon = svg('<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>');
  const truck = svg('<path d="M3 17H1V5h13v12H8m6-9h5l4 5v4h-2m-7 0h2"/><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/>',26);
  const info = svg('<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6m0-10v.3"/>',20);
  const lens = svg('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',20);
  const colorNames = [t("Café","Brown"),t("Arena","Sand")];
  const captions = [t("Perrito dormido en una cama café","Puppy asleep in a brown bed"),t("Vista frontal","Front view"),t("Vista lateral","Side view"),t("Textura de la tela","Fabric texture")];
  const photo = i => '<span class="photo pic'+i+'" role="img" aria-label="'+captions[i]+'"></span>';
  const button = (id,label) => '<button type="button" id="'+id+'">'+label+'</button>';
  const cartLabel = t("Carrito","Cart");
  const orderLabel = t("Agregar al carrito","Add to cart");
  const noStock = t("Agotado","Sold out");
  const productTitle = t("Cama tipo cueva de felpa para perros y gatos pequeños","Plush cave bed for small dogs and cats");
  const installed = location.protocol === "chrome-extension:";
  const $ = id => document.getElementById(id);
  let enabled = true;
  const apply = mtu.start(mtuDemoAdapter);
  let size = "S", color = 0, unavailable = false, timer;
  lab.innerHTML = `
    <div class="bar">
      <strong><img src="../extension/icons/logo.png" alt="Make Temu Usable" width="40" height="40">${t("Demostración local","Local demo")}</strong>
      ${button("clean","")}
      <button type="button" aria-expanded="false" aria-controls="scenarios" id="more">${t("Escenarios","Scenarios")} <span aria-hidden="true">⌄</span></button>
      <a lang="${t("en","es")}" href="?lang=${t("en","es")}">${t("English","Español")}</a>
    </div>
    <div class="bar" id="scenarios" hidden>
      ${button("stock",t("Simular agotamiento","Simulate sold out"))}
      ${button("late",t("Cargar similares con retraso","Delay similar products"))}
      <a href="#bed">${t("Cama","Bed")}</a><a href="#cover">${t("Funda con cupón","Cover with coupon")}</a>
      <a href="#results">${t("Resultados","Results")}</a><a href="#checkout">${t("Pago simulado","Mock checkout")}</a>
      <span role="status" id="notice"></span>
    </div>
    <template id="mtu-recommendations"><section class="related" data-slot="similar">
      <h2>${t("Productos similares","Similar products")}</h2>
      <div><a href="#cover">${photo(3)}${t("Funda para cama","Bed cover")}</a>
      <a href="#bed">${photo(1)}${t("Cama tipo cueva","Cave bed")}</a></div>
    </section></template>`;
  function display(next) {
    enabled = next;
    $("clean").textContent = enabled ? t("Restaurar Temu","Restore Temu") : t("Limpiar Temu","Clean Temu");
    apply(enabled);
  }
  $("clean").onclick = () => {
    const next = !enabled;
    if (installed) mtu.save(next).then(()=>display(next),()=>{});
    else display(next);
  };
  $("more").onclick = () => {
    $("scenarios").hidden = !$("scenarios").hidden;
    $("more").setAttribute("aria-expanded",String(!$("scenarios").hidden));
  };
  function addRelated() {
    shop.querySelector("article[data-sku]")?.append($("mtu-recommendations").content.cloneNode(true));
  }
  $("late").onclick = () => {
    clearTimeout(timer);
    shop.querySelector(".related")?.remove();
    $("notice").textContent = t("Cargando…","Loading…");
    timer = setTimeout(()=>{ addRelated(); $("notice").textContent=t("Carga finalizada","Loaded"); },800);
  };
  $("stock").onclick = () => {
    unavailable = !unavailable;
    update();
  };
  function update() {
    const cover = location.hash === "#cover";
    const price = cover ? (size === "S" ? "MX$89.90" : "MX$104.00") : (size === "S" ? "MX$185.11" : "MX$219.50");
    if ($("price").textContent !== price) $("price").textContent = price;
    $("buy").disabled = unavailable;
    $("buy").textContent = unavailable ? noStock : (cover ? "" : "87 % OFF · ")+orderLabel;
    $("availability").textContent = unavailable ? noStock : (size === "S" ? t("Disponible","In stock") : t("Quedan 2","2 left"));
    $("quantity").disabled = unavailable;
    $("stock").textContent = unavailable ? t("Restaurar existencias","Restore stock") : t("Simular agotamiento","Simulate sold out");
    $("stock").setAttribute("aria-pressed",String(unavailable));
    $("validation").textContent = "";
  }
  function render() {
    clearTimeout(timer);
    $("notice").textContent = "";
    const sku = (location.hash || "#bed").slice(1);
    const cover = sku === "cover";
    const product = cover || sku === "bed";
    $("late").disabled = $("stock").disabled = !product;
    if (!product) {
      shop.innerHTML = `<main class="other" data-sensitive><h1>${sku==="checkout"?t("Pago simulado","Mock checkout"):sku==="cart"?cartLabel:sku==="results"?t("Resultados","Results"):t("Página desconocida","Unknown page")}</h1>
        <div>${photo(1)}<h2>${productTitle}</h2><p>MX$185.11</p><a href="#bed">${t("Volver a la ficha","Return to product")}</a></div></main>`;
      return;
    }
    size = "S"; unavailable = false; color = 0;
    const cartLink = '<a href="#cart" aria-label="'+cartLabel+'"';
    const rating = '<b aria-hidden="true">★</b> 4.4 <span>·</span> 620 '+t("reseñas","reviews");
    const hero = cover ? 3 : 0;
    shop.innerHTML = `<article data-sku="${sku}">
      <div data-slot="app">${t("Descarga la app","Download the app")}</div>
      <header>
        <a class="brand" href="#results">Merca</a>
        <a href="#results" class="search">${lens}${t("Buscar en la tienda de prueba","Search the demo store")}</a>
        ${cartLink} data-cart>${cartIcon}${cartLabel}</a>
      </header>
      <nav><a href="#results">${t("Mascotas","Pets")}</a> <span>›</span> ${t("Perros","Dogs")} <span>›</span> ${t("Camas","Beds")}</nav>
      <main data-slot="sheet">
        <div data-slot="gallery">
          <button id="zoom" aria-label="${t("Ampliar fotografía","Enlarge photo")}">${photo(hero)}</button>
          <div id="thumbs">${captions.map((alt,i)=>'<button aria-pressed="'+(i===hero)+'" data-image="'+i+'">'+photo(i)+'</button>').join("")}</div>
        </div>
        <div data-slot="summary">
          <h1 data-slot="title">${cover ? t("Funda de repuesto para cama tipo cueva","Replacement cover for cave bed") : productTitle}</h1>
          <div data-slot="meta">
            <a href="#results" data-slot="seller">${t("Vendido por","Sold by")} Casa Pardo</a>
            <a href="#reviews" data-slot="rating">${rating}</a>
            <span data-slot="popular">${t("65K+ ventas","65K+ sold")}</span>
          </div>
          <div data-slot="details">
            ${cover?t("Desde","From"):""} <output aria-live="polite" id="price" data-slot="price"></output>
            ${cover?t("con cupón · por unidad","with coupon · per unit"):'<s data-slot="reference">MX$1,449.58</s><span data-slot="discount">87 % OFF</span>'}
          </div>
          ${cover?'<span data-slot="clock">'+t("Termina el 3 de enero a las 18:00","Ends on January 3 at 6 PM")+'</span><span>'+t("100 % algodón","100 % cotton")+'</span>':""}
          <div data-slot="minimum">${info}<div><strong>${t("Pedido mínimo de la tienda","Store order minimum")}</strong><br>${t("MX$160 en tu primer pedido · MX$240 después","MX$160 on your first order · MX$240 afterwards")}</div></div>
          <div data-slot="controls">
            <div class="options">
              <div><strong>Color</strong><button data-slot="choice" id="colors" aria-haspopup="dialog"><i></i><span>${colorNames[0]}</span>⌄</button></div>
              <fieldset id="sizes"><legend>${t("Talla","Size")}</legend>${["S","M","L"].map(s=>'<label><input type="radio" name="size" value="'+s+'" '+(s==="S"?"checked":s==="L"?"disabled":"")+'><span>'+s+(s==="L"?'<span class="sr"> '+noStock+'</span>':"")+'</span></label>').join("")}</fieldset>
              <label>${t("Cantidad","Quantity")}<select data-slot="choice" id="quantity"><option>1</option><option>2</option></select></label>
            </div>
            <span id="availability" role="status"></span>
          </div>
          <div data-slot="delivery">${truck}<div><strong>${t("Envío gratis","Free shipping")}</strong><br>${t("Entrega del 3 al 19 de enero","Delivery January 3–19")}<br>${t("Crédito de MX$35 si la entrega se retrasa","MX$35 credit if delivery is late")}</div></div>
          <button id="buy" data-slot="buy"></button><span id="validation" role="status"></span>
          <details data-slot="warranty"><summary>${t("Envíos, garantías y devoluciones","Shipping, guarantees and returns")}</summary><p>${t("Devoluciones gratis durante 30 días en productos sin usar.","Free returns within 30 days on unused items.")}</p></details>
        </div>
      </main>
      <section data-slot="reviews" id="reviews">
        <h2>${t("Reseñas","Reviews")} <small>${rating}</small></h2>
        <label>${t("Orden","Sort")} <select id="sort"><option>${t("Recomendado","Recommended")}</option><option>${t("Recientes","Newest")}</option></select></label>
        <label><input type="checkbox" id="filter"> ${t("Con foto","With photo")}</label>
        <article><b>${t("Muy cómoda","So cozy")}</b> · <span lang="en">Incentivized Review</span><p>${t("A mi perro le quedó bien la talla M.","Size M was a good fit for my dog.")}</p>${photo(0)}</article>
        <article id="second"><b>${t("Tela suave","Soft fabric")}</b><p>${t("El color es como en las fotos.","The color matches the pictures.")}</p></article>
        <aside>${photo(2)}<div><strong>${t("Cama acolchada","Padded bed")}</strong><br>${t("Patrocinado","Sponsored")}</div></aside>
      </section>
      ${cartLink} data-slot="floating">${cartIcon}${cartLabel}</a>
    </article>
    <dialog id="picker" aria-label="Color">
      <form method="dialog"><h2>Color</h2>${colorNames.map((name,i)=>'<button value="'+i+'">'+name+'</button>').join("")}
      <button value="cancel">${t("Cerrar","Close")}</button></form>
    </dialog>
    <dialog id="large" aria-label="${t("Fotografía","Photo")}"><form method="dialog"><button>${t("Cerrar","Close")}</button></form><div id="large-photo"></div></dialog>`;
    addRelated();
    $("sizes").onchange = e => { size=e.target.value; update(); };
    $("colors").onclick = () => { $("picker").returnValue="cancel"; $("picker").showModal(); };
    $("picker").onclose = () => {
      if ($("picker").returnValue === "cancel") return;
      color = Number($("picker").returnValue);
      $("colors").querySelector("span").textContent = colorNames[color];
      $("colors").querySelector("i").classList.toggle("sand",color === 1);
    };
    $("thumbs").onclick = e => {
      const target = e.target.closest("button");
      if (!target) return;
      for (const thumb of $("thumbs").children) thumb.setAttribute("aria-pressed",String(thumb === target));
      $("zoom").innerHTML = photo(Number(target.dataset.image));
    };
    $("zoom").onclick = () => { $("large-photo").innerHTML=$("zoom").innerHTML; $("large").showModal(); };
    $("buy").onclick = () => { $("validation").textContent=t("Demostración local. No se realizó ninguna compra.","Local demo. No purchase was made."); };
    $("filter").onchange = () => { $("second").hidden=$("filter").checked; };
    $("sort").onchange = () => {
      const first = $("reviews").querySelector("article:not(#second)");
      if ($("sort").selectedIndex) first.before($("second"));
      else first.after($("second"));
    };
    shop.querySelector("[data-slot=rating]").onclick = e => { e.preventDefault(); $("reviews").scrollIntoView(); };
    update();
  }
  window.addEventListener("hashchange",render);
  render();
  if (installed) mtu.watch(display);
  else display(enabled);
})();
