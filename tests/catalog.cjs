// Offline only. No request is forwarded to the shop. No real cart is present.
const {chromium}=require("playwright");
const fs=require("node:fs");
const assert=require("node:assert/strict");
const manifest=require("../extension/manifest.json");
const read=f=>fs.readFileSync("extension/"+f,"utf8");
const {cases,product}=require("./fixture.cjs");
const frame=p=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true,args:["--disable-background-networking","--host-resolver-rules=MAP * ~NOTFOUND"]});
 try {
 const p=await browser.newPage({viewport:{width:1280,height:900}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.setDefaultTimeout(2000);
 await p.route("**/*",r=>r.fulfill({contentType:"text/html",body:'<html lang="es"><style>#rightContent{width:min(540px,100%)}button{background:white;border:none} [role=main]{max-width:100%}</style><div id="main_scale"><header id="mainHeader"><div role="region"><div><div><div role="button">Download the Temu app</div></div></div></div><div role="navigation"><div id="searchBar"><input id="searchInput"></div></div></header><main role="main">'+product(cases[0])+'</main></div></html>'}));
 await p.goto("https://fixture.invalid/mx/test-g-1.html");
 await p.evaluate(()=>{
   window.chrome={storage:{local:{get:async()=>({mtuEnabled:true})},onChanged:{addListener:fn=>window.setEnabled=on=>fn({mtuEnabled:{newValue:on}},"local")}}};
   window.scans=0;
   const orig=Element.prototype.querySelectorAll;
   Element.prototype.querySelectorAll=function(q){if(this.matches('[role=main],#main_scale')&&q.includes("saleTips"))scans++;return orig.call(this,q)};
 });
 for(const f of manifest.content_scripts[0].js)await p.addScriptTag({content:read(f)});
 await p.addStyleTag({content:read("content/styles.css")});
 const count=s=>p.locator(s).count();
 const clean=async on=>{await p.evaluate(v=>setEnabled(v),on);await frame(p)};
 const navigate=async(path,html,lang)=>{await p.evaluate(([path,html,lang])=>{
   history.pushState({},"",path);document.documentElement.lang=lang;
   if(html)document.querySelector("main").innerHTML=html;
 },[path,html,lang]);await frame(p)};
 for(const data of cases){
  const [lang,region,unit,ship,delivery,min,guarantee,buy,ad]=data;
  await navigate("/"+region+"/test-g-2.html",product(data),lang);
  assert.equal(await count('[data-mtu-part="mx-price"]'),1,lang);
  assert.equal(await count("[data-mtu-icon]"),4,lang);
  await p.evaluate(()=>{
    window.clicked=[];
    document.querySelectorAll('[data-id=module] button,#buy').forEach(b=>b.onclick=()=>clicked.push(b.textContent));
    window.nativeBuy=document.getElementById("buy");
  });
  const positions=[];
  for(const k of ["shipping","delivery","minimum","guarantee"]){
    const icon=p.locator('[data-mtu-icon="'+k+'"]');
    const r=await icon.boundingBox();assert.ok(r);positions.push(r);
    await p.mouse.click(r.x+8,r.y+8);
  }
  assert.ok(positions[0].x<positions[1].x && positions[1].x<positions[2].x,JSON.stringify(positions));
  if(lang==="en"){
    assert.equal(await p.locator('#mainHeader [role="button"]').isVisible(),false);
    assert.ok(await p.locator('#searchInput').isVisible());
    for(const width of [1920,1280,768,390]){
      await p.setViewportSize({width,height:900});
      await frame(p);
      assert.ok(await p.evaluate(()=>{
        const fields=[...document.querySelectorAll('[data-mtu-icon]')].map(n=>n.parentElement.getBoundingClientRect());
        return document.documentElement.scrollWidth<=innerWidth && fields.every((a,i)=>a.width>0 &&
          fields.slice(i+1).every(b=>a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top));
      }),"overlap or horizontal scroll "+width);
    }
    await p.setViewportSize({width:1280,height:900});
  }
  await p.selectOption("#color","B");await p.selectOption("#size","M");
  await p.click("#buy");
  assert.deepEqual(await p.evaluate(()=>clicked),[ship,delivery,min,guarantee,buy+" · 15% OFF"]);
  await p.click("[data-mtu-title-toggle]");
  assert.equal(await p.getAttribute("[data-mtu-title-toggle]","aria-expanded"),"true");
  await p.evaluate(()=>{
    const promo=document.createElement("aside");
    promo.style.position="fixed";promo.textContent="Spin to win!";
    document.querySelector("main").append(promo);
  });
  await frame(p);
  assert.equal(await p.locator("aside").isVisible(),false);
  await p.evaluate(()=>document.querySelector("aside").textContent="Spin to win! Minimum order $20");
  await frame(p);assert.ok(await p.locator("aside").isVisible());
  await p.evaluate(()=>{const dialog=document.createElement("dialog");dialog.textContent="Login coupon";document.body.append(dialog);dialog.showModal()});
  await frame(p);assert.equal(await count("[data-mtu-clean]"),1);
  assert.equal(await count("dialog [data-mtu-part]"),0);assert.ok(await p.locator("dialog").last().isVisible());
  await p.evaluate(()=>{const d=document.querySelector("dialog[open]");d.close();d.innerHTML='<input type="password">';d.showModal()});
  await frame(p);assert.equal(await count("[data-mtu-clean]"),0);
  await p.evaluate(()=>document.querySelector("dialog[open]").close());await frame(p);
  assert.equal(await count("[data-mtu-icon]"),4);
  await clean(false);assert.equal(await count("[data-mtu-part],[data-mtu-title-toggle],[data-mtu-icon]"),0);
  assert.ok(await p.evaluate(()=>nativeBuy===document.querySelector("#buy")&&color.value==="B"&&size.value==="M"));
  await clean(true);
  await p.evaluate(()=>{document.documentElement.lang="en";document.querySelector("#buy").textContent="Add to cart"});
  await frame(p);
  assert.equal(await p.textContent("#buy"),"Add to cart");
  assert.equal(await p.textContent("[data-mtu-title-toggle]"),"Show full title");
  const card='<div role="group"><div data-tooltip="goodContainer-1"><h3>Product</h3><span data-type="price">12</span><span class="label">'+ad+'</span></div></div>';
  for(const path of ["/search_result.html","/category.html","/hogar-y-cocina-o3-36.html","/-o3-1107.html","/channel/best-sellers.html","/"]){
    await navigate("/"+region+path,'<div id="home_recommend_list">'+card.repeat(2)+'</div>',lang);
    assert.equal(await count('main [data-mtu-part="hide"]'),2,"not cleaned "+path);
    const scans=await p.evaluate(()=>window.scans);
    await p.evaluate(()=>{for(let i=0;i<100;i++)document.querySelector(".label").textContent="12 "+i});
    await frame(p);
    assert.equal(await count('main [data-mtu-part="hide"]'),1);
    assert.equal(await p.evaluate(()=>window.scans),scans);
  }
  // Home draws a black pill behind the hovered header control. Its dark text must show.
  const pills=await p.evaluate(async()=>{
    const nav=document.querySelector('#mainHeader [role="navigation"]'),row=document.createElement("div"),style=document.createElement("style");
    row.id="pills";row.innerHTML='<a href="/new">New</a><div class="wrap"><div role="button" aria-haspopup="true">Categories<div class="menu"><a href="/x">Hot</a></div></div></div><div role="link" aria-label="Cart">Cart</div>';
    style.textContent='#pills a::after,#pills .wrap::after,#pills [role=link]::after{content:"";background:#000}#pills .menu a::after{background:rgba(0,0,0,.03)}';
    document.head.append(style);nav.append(row);
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const bg=s=>getComputedStyle(row.querySelector(s),"::after").backgroundColor,out=[":scope > a",".wrap",'[role=link]',".menu a"].map(bg);
    row.remove();style.remove();return out;
  });
  assert.deepEqual(pills,["rgb(241, 241, 239)","rgb(241, 241, 239)","rgb(241, 241, 239)","rgba(0, 0, 0, 0.03)"]);
  // Best sellers wrap each card once, search results twice. A hidden ad leaves no gap in either.
  const cell=(id,inner,label)=>'<div id="'+id+'" style="width:100px;height:90px">'+(inner?"<div>":"")+card.replace('class="label">'+ad,'class="label">'+label)+(inner?"</div>":"")+'</div>';
  await navigate("/"+region+"/channel/best-sellers.html",'<div role="region" style="display:flex">'+cell("one",false,ad)+cell("two",false,"12")+cell("three",true,ad)+cell("four",true,"12")+'</div>',lang);
  for(const [id,seen] of [["one",false],["two",true],["three",false],["four",true]])assert.equal(await p.locator("#"+id).isVisible(),seen,"cell "+id);
  console.log("PASS",lang,unit,"icons, action, variants, modal, navigation, listing batch");
 }
 // Red annotations: hide only separate decorations and keep real controls.
 const flat=product(cases[0])
   .replace('<h1>', '<div id="promo" style="max-height:100px"><div data-splide><ul><li tabindex="-1">ENVÍO GRATIS</li></ul></div></div><h1>')
   .replace('Envío gratis</button>', 'Envío gratis para este artículo</button>')
   .replace('<button role="button">Envío','<button role="button" aria-label="Envío gratis para este artículo"><svg id="oldIcon"></svg>Envío')
   .replace('<div id="goods_price">','<div role="button" aria-label="#9 Más vendidos de este vendedor" id="rank">#9 Más vendidos | 1.2K+ ventas</div><div id="goods_price" style="display:flex">')
   .replace('<span>+ tax</span>', '<span>+ tax</span><div translate="no" role="button">MX$18.12 antes de las promociones</div><div translate="no">20.96</div><div translate="no">33% OFF</div><div translate="no">Precio más bajo entre artículos similares de Temu</div><div id="stock" translate="no">3 disponible(s)</div>')
   .replace('<div role="radiogroup">','<div role="button" id="verified">Todas las reseñas son de compras verificadas</div><div role="radiogroup">')
   .replace('id="buy"','id="buy" style="background:orange"');
 await navigate("/mx/example-g-5.html",flat,"es");
 await p.addStyleTag({content:'#rightContent::before,[data-id=module]::before{content:"";display:block}'});
 await frame(p);
 for(const selector of ["#mainHeader [role=region]","#promo","#rank","#verified","#stock","#oldIcon"]){
   assert.equal(await p.locator(selector).isVisible(),false,selector);
 }
 assert.equal(await count('[data-mtu-part="mx-detail"]'),5);
 assert.equal(await count('[data-mtu-part="mx-detail"]:visible'),0);
 assert.equal(await p.locator("#buy").evaluate(n=>getComputedStyle(n).backgroundColor),"rgb(32, 32, 31)");
 assert.ok(await p.locator("#mainHeader #searchBar").isVisible());
 assert.ok(await p.locator("#goods_price").getByText("+ tax").isVisible());
 const icons=await p.locator('[data-mtu-icon]:not([data-mtu-icon=guarantee])').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().y));
 assert.ok(Math.max(...icons)-Math.min(...icons)<6,JSON.stringify(icons));
 await p.locator("[data-mtu-details]").press("Enter");
 assert.equal(await count('[data-mtu-part="mx-detail"]:visible'),5);
 await p.locator("[data-mtu-details]").press("Space");
 await p.evaluate(()=>{document.querySelector("#stock").textContent="Agotado";document.querySelector("#promo li").textContent="Envío gratis desde MX$100";});
 await frame(p);
 assert.ok(await p.locator("#stock").isVisible());
 assert.ok(await p.locator("#promo").isVisible());
 await clean(false);
 assert.equal(await count("[data-mtu-details],[data-mtu-part]"),0);
 for(const selector of ["#mainHeader [role=region]","#rank","#verified"])assert.ok(await p.locator(selector).isVisible());
 await clean(true);
 console.log("PASS flat layout, details keyboard, icon row, original and reused nodes");
 // A product can have only the deadline and a combined discount/timer.
 const timed=product(cases[0])
   .replace('<div id="goods_price">','<div id="goods_price" style="display:flex"><div id="last" translate="no"><span data-type="0">ÚLTIMO DÍA</span></div>')
   .replace('MX$123.45','Est. MX$123.45')
   .replace('>MX$</span>','>Est. </span><span data-type="0" aria-hidden="true">MX$</span>')
   .replace('<span>+ tax</span>','<div translate="no" id="deal"><span data-type="0">MX$15.40 DE DTO.</span><div data-type="700">03:20:10</div></div>');
 await navigate("/mx/watch-g-7.html",timed,"es");
 const visiblePrice=()=>p.locator("#goods_price > :visible").evaluateAll(nodes=>nodes.map(n=>n.id||n.dataset.mtuPart||n.textContent));
 assert.deepEqual(await visiblePrice(),["mx-price","Precio y disponibilidad"]);
 assert.ok(await p.locator('[data-mtu-part="mx-price"]').innerText().then(t=>t.includes("Est.")));
 await p.evaluate(()=>document.querySelector('#deal [data-type="700"]').firstChild.data="03:20:09");
 await p.locator("[data-mtu-details]").press("Enter");
 assert.ok(await p.locator("#last").isVisible());
 assert.ok(await p.locator("#deal").isVisible());
 assert.match(await p.innerText("#deal"),/03:20:09/);
 assert.ok((await p.locator("#last").boundingBox()).y >= (await p.locator("[data-mtu-details]").boundingBox()).y);
 await p.locator("[data-mtu-details]").press("Space");
 assert.deepEqual(await visiblePrice(),["mx-price","Precio y disponibilidad"]);
 await clean(false);
 assert.ok(await p.locator("#last").isVisible() && await p.locator("#deal").isVisible());
 assert.equal(await count("[data-mtu-details]"),0);
 await clean(true);
 console.log("PASS price alone, deadline and live discount timer in disclosure");
 // Cleaning should preserve the two native targets and remove just the seasonal strip.
 const quick=product(cases[0])
   .replace('<h1>', '<h1><span id="fast" role="button" tabindex="0"><span>Entrega más rápida: 7 DÍAS HÁBILES</span></span>')
   .replace('</h1>', '</h1><a id="seller" href="/mall.html" aria-label="Vendido por comerciante">Vendido por comerciante</a><span id="rating">4.4 ★</span>')
   .replace('<select id="color">','<div id="season" style="background-color:red"><div tabindex="0" role="button">OFERTA DE TEMPORADA<span>Termina en </span><span data-type="700">10:05:35:16</span></div></div><select id="color">');
 await navigate("/mx/example-g-6.html",quick,"es");
 const tip=p.locator("[data-mtu-tooltip]");
 assert.equal(await count("[data-mtu-glyph]"),2);
 assert.equal(await p.locator("#season").isVisible(),false);
 assert.ok(await p.locator("#rating").isVisible());
 assert.ok(await p.locator("#selectCount").isVisible());
 await p.evaluate(()=>{
   window.activated=[];
   for(const id of ["fast","seller"]) document.getElementById(id).onclick=e=>{e.preventDefault();activated.push(id)};
 });
 for(const [id,expected] of [["fast","Entrega más rápida: 7 DÍAS HÁBILES"],["seller","Vendido por comerciante"]]){
   const target=p.locator("#"+id);
   assert.equal((await target.boundingBox()).width,32);
   await target.hover();
   await tip.waitFor();
   assert.equal(await tip.textContent(),expected);
   await p.keyboard.press("Escape");
   assert.equal(await tip.count(),0);
   await p.mouse.move(0,0);
   await target.focus();
   assert.equal(await tip.textContent(),expected);
   await target.click();
 }
 assert.deepEqual(await p.evaluate(()=>activated),["fast","seller"]);
 await p.evaluate(()=>document.querySelector("#season [data-type]").textContent="10:05:35:15");
 await frame(p);
 assert.equal(await p.locator("#season").isVisible(),false);
 await p.evaluate(()=>{
   const image=document.createElement("img");
   image.alt="OFERTA DE TEMPORADA";
   document.querySelector("#season div").firstChild.replaceWith(image);
 });
 await frame(p);
 assert.equal(await p.locator("#season").isVisible(),false);
 await clean(false);
 assert.ok(await p.locator("#season").isVisible());
 await clean(true);
 assert.equal(await p.locator("#season").isVisible(),false);
 await p.selectOption("#size","M");
 await p.evaluate(()=>document.querySelector("#season div").textContent="Entrega disponible desde mañana");
 await frame(p);
 assert.ok(await p.locator("#season").isVisible());
 await clean(false);
 assert.equal(await count("[data-mtu-glyph],[data-mtu-tooltip]"),0);
 assert.equal(await p.textContent("#seller"),"Vendido por comerciante");
 assert.equal(await p.inputValue("#size"),"M");
 await clean(true);
 console.log("PASS seller, speed, tooltip, Escape, native clicks, countdown, reuse & restore");
 // The campaign can be a sibling of the quantity wrapper without
 // activity properties, or an image with a rolling, localized clock.
 // Anonymized Temu markup. The accessible deadline follows the visual timer.
 const seasonalRow=`<div id="seasonRow"><div><img alt="" data-cui-image="1" aria-hidden="true">
   <div><div><div translate="no"><span data-type="0">OFERTA DE TEMPORADA</span></div></div>
   <div><div></div><div aria-hidden="true"><div aria-hidden="true">
   <span dir="ltr" role="timer" aria-live="off"><span>10</span><span>:</span><span>05</span><span>:</span><span>23</span><span>:</span><span>18</span></span>
   </div><span>Termina en</span><img alt="" data-cui-image="1" aria-hidden="true"></div>
   <span>Termina el 4 ene a las 11:59 pm</span></div></div><div></div></div></div>`;
 await navigate("/mx/season-g-91.html",product(cases[0]).replace('<select id="color">','<div id="seasonFrame" style="background-color:#D9001B;padding:3px">'+seasonalRow+'</div><select id="color">'),"es");
 const row=p.locator("#seasonRow"), wrapper=p.locator("#seasonFrame");
 assert.equal(await row.isVisible(),false,"seasonal row with accessible deadline");
 assert.equal(await wrapper.boundingBox(),null,"no residual seasonal stripe");
 // A clickable countdown is the only child of a fixed-height backdrop.
 await wrapper.evaluate(n=>{
   n.style.height="36px";
   const promo=n.firstElementChild;
   promo.tabIndex=0;
   promo.setAttribute("role","button");
   promo.querySelector('[data-type="0"]').textContent="Oferta de temporada";
   promo.querySelector('[role="timer"]').parentElement.parentElement.nextElementSibling.textContent="Termina el 31 dic a las 11:59 pm";
   promo.firstElementChild.lastElementChild.innerHTML='<svg aria-hidden="true"><path/></svg>';
 });
 await frame(p);
 assert.equal(await wrapper.boundingBox(),null,"no dark backdrop around clickable seasonal row");
 await wrapper.evaluate(n=>n.insertAdjacentHTML("beforeend","<button>Guía de tallas</button>"));
 await frame(p);assert.ok(await wrapper.locator("button").isVisible());
 await wrapper.evaluate(n=>n.lastElementChild.remove());
 await frame(p);assert.equal(await wrapper.boundingBox(),null);
 await p.selectOption("#size","M");
 await p.fill("#selectCount","2");
 await p.evaluate(()=>document.querySelector("#buy").addEventListener("click",()=>window.testBuy=true));
 await p.click("#buy");
 assert.ok(await p.evaluate(()=>window.testBuy));
 await clean(false);assert.ok(await row.isVisible());
 await clean(true);
 await row.evaluate(n=>n.querySelector('[role="timer"] span').textContent="09");
 await frame(p);assert.equal(await row.isVisible(),false);
 await row.evaluate(n=>n.insertAdjacentHTML("beforeend","<button>Guía de tallas</button>"));
 await frame(p);assert.ok(await row.isVisible());
 assert.equal(await p.inputValue("#size"),"M");
 assert.equal(await p.inputValue("#selectCount"),"2");
 const bigSale=seasonalRow.replace("OFERTA DE TEMPORADA","GRAN VENTA")
   .replace("4 ene","31 dic").replace(">10<",">06<").replace(">05<",">03<")
   .replace(">23<",">42<").replace(">18<",">16<");
 for(const markup of [bigSale,bigSale.replace('<div id="seasonRow"><div>','<div id="seasonRow">').slice(0,-6)]){
   const orange='<div id="orange" style="background-color:#FB7701;height:36px">'+markup+'</div>';
   await navigate("/mx/big-sale-g-92.html",product(cases[0]).replace('<select id="color">',orange+'<select id="color">'),"es");
   const frameBar=p.locator("#orange");
   assert.equal(await frameBar.boundingBox(),null,"GRAN VENTA including orange background");
   await p.locator("#orange [role=timer] span").last().evaluate(n=>n.textContent="15");
   await frame(p);assert.equal(await frameBar.boundingBox(),null);
   assert.ok(await p.locator("#selectCount").isVisible() && await p.locator("#buy").isVisible());
   await clean(false);assert.ok(await frameBar.isVisible());
   await clean(true);assert.equal(await frameBar.boundingBox(),null);
   await frameBar.evaluate(n=>n.insertAdjacentHTML("beforeend","<button>Guía de tallas</button>"));
   await frame(p);assert.ok(await frameBar.locator("button").isVisible());
 }
 console.log("PASS GRAN VENTA, clock update, orange background, controls and restore");
 const stripCases=[
   '<div data-id="promotion" style="background:crimson"><a href="#promo"><i>OFERTA</i><i>DE</i><i>TEMPORADA</i> | Termina en <span>10 días 03 h 15 min 21 s</span></a></div>',
   '<div style="background-color:#bd0022"><div><i>Termina en</i><span>03:24:21:02</span></div></div>',
   '<header><div role="button" aria-label="Oferta de temporada"><span data-type="700">10:05:33:12</span></div></header>',
   '<div style="background-color:#cc0020"><img alt="OFERTA DE TEMPORADA"><span>Termina en</span><span> 08 : 22 : 10 </span></div>',
   '<div><div><b>OFERTA DE TEMPORADA</b><span>Termina en 8h 21m</span></div></div>',
   '<div style="background-color:red"><div role="button"><img alt=""><span>Termina en 10:12:59:32</span></div></div>'
 ];
 for(const [i,strip] of stripCases.entries()){
   const html=product(cases[0]).replace('--activity-banner-layer-color:orange','padding:0')
    .replace('<select id="color">',strip.replace(/^<(div|header)/,'<$1 id="strip"')+'<div><select id="color">')
    .replace('value="1"></div>', 'value="1"></div></div>');
   await navigate("/mx/strip-g-"+(10+i)+".html",html,"es");
   const bar=p.locator("#strip");
   assert.equal(await bar.isVisible(),false,"seasonal wrapper "+i);
   assert.ok(await p.locator("#selectCount").isVisible() && await p.locator("#buy").isVisible());
   await clean(false);assert.ok(await bar.isVisible());
   await clean(true);assert.equal(await bar.isVisible(),false);
   await bar.evaluate(n=>n.textContent="Oferta de temporada · Pedido mínimo MX$200");
   await frame(p);assert.ok(await bar.isVisible());
 }
 console.log("PASS seasonal campaign wrappers, split text, image, aria, original and reuse");
 const double=timed.replace('<select id="color">','<button id="primary">Añadir al carrito</button><select id="color">')
   .replace('Agregar al carrito · 15% OFF','¡Agrega ya! ¡Último día con apróx. 62% de DTO.! La entrega más rápida es en 7 días hábiles');
 await navigate("/mx/double-g-8.html",double,"es");
 const secondary=p.locator("#buy");
 assert.match(await secondary.textContent(),/Agrega ya/);
 assert.equal(await secondary.isVisible(),false);
 assert.ok(await p.locator("#primary").isVisible());
 assert.ok(await p.locator("#selectCount").isVisible());
 await p.evaluate(()=>{window.first=document.querySelector("#primary");window.second=document.querySelector("#buy");first.disabled=true});
 await frame(p);
 assert.ok(await secondary.isVisible());
 await p.evaluate(()=>{first.disabled=false;first.style.display="none"});
 await frame(p);
 assert.ok(await secondary.isVisible());
 await p.evaluate(()=>{first.style.display=""});
 await frame(p);
 assert.equal(await secondary.isVisible(),false);
 await clean(false);
 assert.ok(await secondary.isVisible());
 assert.ok(await p.evaluate(()=>first===document.querySelector("#primary")&&second===document.querySelector("#buy")));
 await clean(true);
 assert.equal(await secondary.isVisible(),false);
 await p.evaluate(()=>first.remove());
 await frame(p);
 assert.ok(await secondary.isVisible());
 console.log("PASS promotional duplicate, primary disabled, hidden, removed and restored");
 // Narrow SKU summary beside a fixed-width native action.
 const compactSku=double.replace('<button id="primary">Añadir al carrito</button>',"")
   .replace('<input id="selectCount" value="1">',`
   <div id="skuRow" style="display:flex;align-items:flex-start;gap:10px;width:100%">
     <img alt="" width="64" height="64" style="flex:none">
     <div style="min-width:0;flex:1;overflow-wrap:anywhere">Cantidad: 75 Piezas
       <div style="display:flex;align-items:center;gap:8px">
         <label for="selectCount" style="min-width:0;word-break:break-all">Cant.</label>
         <select id="selectCount" style="width:90px;flex:none;height:32px"><option>1</option><option>2</option></select>
       </div>
     </div>
     <div data-id="button" style="width:380px;flex:none"><button id="primary" role="button">Añadir al carrito</button></div>
   </div>`);
 await navigate("/mx/compact-g-10.html",compactSku,"es");
 await p.selectOption("#selectCount","2");
 for(const width of [607,460,320,260]){
   await p.locator("#rightContent").evaluate((el,w)=>el.style.setProperty("width",w+"px","important"),width);
   await frame(p);
   const [row,label,qty,add]=await Promise.all(["#skuRow","label[for=selectCount]","#selectCount","#primary"].map(sel=>p.locator(sel).boundingBox()));
   assert.ok(label.height<29 && label.x+label.width<=qty.x,"horizontal quantity label "+width);
   assert.ok(add.x+add.width<=row.x+row.width+1 && qty.x+qty.width<=row.x+row.width+1,"fits "+width);
   if(width>=460) assert.ok(qty.x+qty.width<add.x && Math.abs(qty.y+qty.height/2-add.y-add.height/2)<14,"aligned "+width);
   else assert.ok(add.y>=qty.y+qty.height,"stacked "+width);
 }
 await clean(false);assert.equal(await p.inputValue("#selectCount"),"2");
 assert.equal(await p.locator("#skuRow").evaluate(el=>getComputedStyle(el).flexWrap),"nowrap");
 await clean(true);
 console.log("PASS compact quantity and add alignment, reflow and restore");
 // Product breadcrumb and a synthetic native header. No account data.
 const crumbs='<div id="crumbs" style="padding:10px"><nav aria-label="Ruta de navegación"><ol><li><a href="/mx">Inicio</a><span><svg aria-hidden="true"></svg></span></li><li><a href="/mx/category">Categoría</a></li><li><span aria-current="page" tabindex="-1">Artículo</span></li></ol></nav></div>';
 await navigate("/mx/heading-g-19.html",crumbs+product(cases[0]),"es");
 await p.evaluate(()=>{
   const nav=document.querySelector("#mainHeader [role=navigation]");
   nav.insertAdjacentHTML("beforeend",`<button id="account"><img alt=""><span>Hola, Test</span><span>Pedidos y cuenta</span></button>
    <a id="help" href="#help"><svg aria-hidden="true"></svg>Ayuda</a>
    <div id="language" role="button" tabindex="0"><span>Español</span></div>
    <a id="cart" href="/cart">Carrito</a><div role="menu"><button>Ayuda</button></div>`);
   window.headerClicks=[];
   nav.addEventListener("click",event=>{event.preventDefault();headerClicks.push(event.target.id)});
 });
 await frame(p);
 assert.equal(await p.locator("#crumbs").boundingBox(),null);
 for(const [id,name] of [["account",/Pedidos y cuenta/],["help",/Ayuda/],["language",/Español/]]){
   const trigger=p.locator("#"+id);
   assert.equal((await trigger.boundingBox()).width,40);
   assert.match(await trigger.ariaSnapshot(),name);
   await trigger.focus();
   await trigger.click();
 }
 assert.deepEqual(await p.evaluate(()=>headerClicks),["account","help","language"]);
 assert.equal(await count('#mainHeader [data-mtu-glyph]'),3);
 assert.equal(await count('#cart[data-mtu-part],[role=menu] [data-mtu-part]'),0);
 await p.locator("#crumbs").evaluate(el=>el.insertAdjacentHTML("beforeend","<button>Compartir</button>"));
 await frame(p);
 assert.ok(await p.locator("#crumbs button").isVisible());
 assert.equal(await p.locator("#crumbs nav").isVisible(),false);
 await clean(false);
 assert.equal(await count('#mainHeader [data-mtu-glyph]'),0);
 assert.ok(await p.locator("#crumbs nav").isVisible());
 await clean(true);
 console.log("PASS header icons, native clicks, accessible names, breadcrumb, sibling control and restore");
 // Anonymized guarantee carousel and separate security trigger.
 const trust=`<div id="safe" role="button" tabindex="0"><svg></svg>Pagos seguros · Privacidad segura</div>
 <div id="guarantees"><div tabindex="0" data-aria-enter="1" aria-label="Garantía de pedidos" role="button"><svg></svg><img alt="" aria-hidden="true"><h2>Garantía de pedidos</h2></div>
 <div tabindex="0" role="button" data-aria-enter="1"><div role="region">
 <div><div role="button" tabindex="0" aria-controls="benefit-track" aria-label="Anterior"></div><div role="button" tabindex="0" aria-controls="benefit-track" aria-label="Siguiente"></div></div>
 <div id="benefit-track" aria-live="polite" aria-atomic="true"><ul role="presentation">
 <li tabindex="-1"><div translate="no"><span data-type="0">Devoluciones gratis</span></div></li>
 <li tabindex="-1"><div translate="no"><span data-type="0">MX$35.00 de crédito por retraso</span></div></li></ul></div></div></div></div>`;
 await navigate("/mx/benefits-g-21.html",product(cases[0]).replace('Garantía de pedidos</button>', 'Garantía de pedidos</button>'+trust),"es");
 for(const sel of ["#safe","#guarantees"])assert.equal(await p.locator(sel).boundingBox(),null,sel);
 assert.ok(await p.locator("#buy").isVisible() && await p.locator('[data-mtu-part="mx-minimum"]').isVisible());
 await clean(false);assert.ok(await p.locator("#safe").isVisible() && await p.locator("#benefit-track").isVisible());
 await clean(true);
 await p.evaluate(()=>{
   document.querySelector("#safe").append(" · Pedido mínimo MX$160");
   document.querySelector("#guarantees").insertAdjacentHTML("beforeend","<button>Consultar entrega</button>");
 });
 await frame(p);
 assert.ok(await p.locator("#safe").isVisible() && await p.locator("#guarantees button").isVisible());
 console.log("PASS security and guarantee rows, mixed content, restore");
 // Native summary with five layered SVG stars and a fractional final fill.
 const stars=[100,100,100,100,80].map(w=>`<div><svg style="width:19px"></svg><div style="width:${w}%"><svg></svg></div></div>`).join("");
 const reviewHtml=`<div id="reviewContent"><div><div><div>211 reseñas</div><div></div>
 <div role="link" tabindex="0" aria-label="4.8 de cinco estrellas"><span aria-hidden="true">4.8</span><div aria-hidden="true"><div>${stars}</div></div></div></div></div>
 <div></div><div><div><div tabindex="0" role="button" aria-label="Más recientes">Más recientes</div></div></div>
 <div><div role="button"><div role="button">Reseña con incentivo</div><section><div>Texto de prueba</div></section></div></div>
 <div role="button"><span>Ver todas las reseñas</span></div></div>`;
 await navigate("/mx/reviews-g-31.html",product(cases[0]).replace('<div id="rightContent">',reviewHtml+'<div id="rightContent">'),"es");
 const toggle=p.locator("[data-mtu-reviews]");
 const recent=p.locator('#reviewContent [aria-label="Más recientes"]');
 const notice=p.getByText("Reseña con incentivo",{exact:true}).first();
 const star=p.locator('#reviewContent [role=link] svg').first();
 assert.equal(await toggle.count(),1);
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 assert.equal(await recent.isVisible(),false);
 assert.equal(await p.locator("#reviewContent section").first().isVisible(),false);
 assert.ok((await star.boundingBox()).width>=24);
 await toggle.press("Enter");
 assert.ok(await notice.isVisible());
 await recent.evaluate(el=>el.onclick=()=>{el.dataset.testClicked="yes"});
 await recent.click();
 assert.equal(await recent.getAttribute("data-test-clicked"),"yes");
 await p.locator("#reviewContent section").first().evaluate(el=>el.append("!"));
 await frame(p);
 assert.equal(await toggle.getAttribute("aria-expanded"),"true");
 await toggle.press("Space");
 assert.equal(await notice.isVisible(),false);
 await clean(false);
 assert.equal(await toggle.count(),0);
 assert.ok(await notice.isVisible());
 assert.equal((await star.boundingBox()).width,19);
 await clean(true);
 await p.locator("#reviewContent").evaluate(el=>el.replaceWith(el.cloneNode(false)));
 await frame(p);assert.equal(await toggle.count(),0);
 console.log("PASS large native stars, review toggle, keyboard, filters, incentive and restore");
 const detailsHtml=`<div id="goodsDetail"><div><div>Detalles del producto</div>
 <div><div role="button" aria-label="Guardar" tabindex="0">Guardar</div><div role="button" aria-haspopup="dialog">Reportar</div></div></div>
 <div><div>Material principal</div><div role="button" aria-label="Ver más detalles del producto" tabindex="0">Ver todos los detalles</div></div></div>`;
 await navigate("/mx/panels-g-33.html",product(cases[0]).replace('<div role="radiogroup">',reviewHtml+detailsHtml+'<div role="radiogroup">'),"es");
 const detailsToggle=p.locator("[data-mtu-product-details]");
 const more=p.locator('#goodsDetail [aria-label="Ver más detalles del producto"]').first();
 assert.equal(await detailsToggle.count(),1);
 assert.equal(await detailsToggle.textContent(),"Ver detalles");
 assert.equal(await more.isVisible(),false);
 assert.ok(await p.locator('#goodsDetail [aria-label="Guardar"]').isVisible());
 await detailsToggle.press("Enter");
 assert.ok(await more.isVisible());
 assert.equal(await toggle.getAttribute("aria-expanded"),"false");
 await more.evaluate(el=>el.append("!"));await frame(p);
 assert.equal(await detailsToggle.getAttribute("aria-expanded"),"true");
 await toggle.click();
 await detailsToggle.press("Space");
 assert.equal(await more.isVisible(),false);
 assert.ok(await notice.isVisible());
 await clean(false);assert.equal(await detailsToggle.count(),0);assert.ok(await more.isVisible());
 await clean(true);assert.equal(await detailsToggle.count(),1);assert.equal(await more.isVisible(),false);
 console.log("PASS independent product details and reviews, keyboard, native controls and restore");
 const photoRow=(id,index,attrs)=>`<div id="${id}" style="margin-bottom:5px"><div data-index="${index}" role="button"><div><img width="100" height="100" data-index="${index}" ${attrs}></div></div></div>`;
 const detailHtml=`<ol><li data-index="3"><img id="topPhoto" width="60" height="60" src="https://fixture.invalid/a.jpg?thumbnail=60"></li></ol>
 <div id="goodsDetail"><div><div>Material</div><div><video></video></div>
 ${photoRow("repeat",1,'src="data:," data-src="https://fixture.invalid/a.jpg?thumbnail=800"')}
 ${photoRow("unique",2,'src="https://fixture.invalid/b.jpg"')}
 </div><div role="button">Ver más</div></div>`;
 await navigate("/mx/photos-g-32.html",product(cases[0]).replace('<div role="radiogroup">',detailHtml+'<div role="radiogroup">'),"es");
 const repeat=p.locator("#repeat");
 assert.equal(await repeat.boundingBox(),null);
 for(const sel of ["#unique","#topPhoto","#goodsDetail video","#goodsDetail > [role=button]","#buy"])assert.ok(await p.locator(sel).isVisible(),sel);
 await p.locator("#topPhoto").evaluate(n=>n.removeAttribute("src"));await frame(p);
 assert.ok(await repeat.isVisible());
 await p.locator("#topPhoto").evaluate(n=>n.dataset.src="https://fixture.invalid/a.jpg");await frame(p);
 assert.equal(await repeat.boundingBox(),null);
 await clean(false);assert.ok(await repeat.isVisible());
 await clean(true);assert.equal(await repeat.boundingBox(),null);
 await repeat.evaluate(n=>n.append("Información adicional"));await frame(p);
 assert.ok(await repeat.isVisible());
 console.log("PASS duplicate detail photos, lazy sources, gallery changes, unique media and restore");
 // Explore: Temu Mexico also uses the bare /mx route.
 const exploreHtml=`<div><section id="js-home-banner"><img alt="Oferta navideña"></section>
 <div><section><div id="green">¿Por qué elegir Temu? Pagos seguros</div>
 <div id="warning"><div role="button">Ten cuidado con los mensajes sobre entregas</div></div></section></div>
 <div><section id="sales"><section id="js-home-card-flash"><a>Ofertas relámpago</a></section>
 <section id="js-home-card-clear"><a>Ofertas de liquidación</a></section></section></div></div>
 <div><div><div><h2 aria-label="Explora tus intereses">Explora tus intereses</h2></div>
 <div role="tablist"><div role="tab" aria-selected="true" aria-controls="home_recommend_list">Recomendado</div></div>
 <div id="home_recommend_list" role="tabpanel"><div role="region">
 <div id="adSlot"><div><div role="group"><div data-tooltip="goodContainer-ad"><h3>Test</h3><span data-type="price">10</span><span>Anuncio</span></div></div></div></div>
 <div role="group"><div data-tooltip="goodContainer-test"><h3><div><div>Selección destacada</div></div>Artículo</h3>
 <div data-type="price">MX$100.50</div><span data-type="priceText">Último día</span>
 <span data-type="saleTips">12 ventas</span><span data-type="noSaleTips">En 30 carritos</span>
 <div data-tag-text="MEJOR CALIFICADO">MEJOR CALIFICADO</div><div data-tag-text="QUEDA(N) 2">QUEDA(N) 2</div>
 <div data-contrast-skip="true">Vendedor estrella</div><div data-contrast-skip="true">Marca: Test</div>
 <button data-type="goodsCart">Agregar</button></div></div></div></div></div></div>`;
  // Every home route shows the header and clean products. The wheel lives outside the page.
  await p.evaluate(()=>{document.querySelector("#main_scale").insertAdjacentHTML("beforeend",'<footer id="foot">Company info</footer>');
    document.body.insertAdjacentHTML("beforeend",'<div id="wheelBox" data-pc-download-benefit-modal="big_turntable"><div id="wheel1" role="button" tabindex="0" aria-label="BONUS COUPONS" style="--coupon-float-start-left:50%;position:fixed">BONUS COUPONS<div role="button" aria-label="close">x</div></div></div>')});
  const homeOut=["#js-home-banner","#green","#warning","#sales","#later","h2","[role=tab]","#adSlot","#foot","#wheel1","h3 > div > div","[data-type=priceText]","[data-type=saleTips]","[data-type=noSaleTips]","[data-tag-text^=MEJOR]","[data-tag-text^=NEW]","#star","#shortcut","#brand","#badges","#moving"];
 const homeIn=["#searchBar","#photo","[data-mtu-part=mtu-card] h3","[data-mtu-part=mtu-card] [data-type=price]","[data-type=goodsCart]","[data-tag-text^=QUEDA]","#more"];
 const homeHtml=exploreHtml.replace('<div><section id="sales">','<div id="later">Shop now, pay later</div><div><section id="sales">')
   .replace('<div data-tooltip="goodContainer-test">','<div data-tooltip="goodContainer-test"><div data-tooltip="goodsImage-1"><div id="photo">Foto</div><div id="shortcut" role="button" tabindex="0">Power Tools From $1.56<div role="button" tabindex="-1">x</div></div></div>')
   .replace('<div data-contrast-skip="true">Marca: Test</div>','<div id="star" data-contrast-skip="true">Star store</div><div data-tag-text="NEW ARRIVALS in Tools">NEW ARRIVALS in Tools</div><div id="moving" style="height:20px"><div style="animation-duration:14s"><div><div><div data-contrast-skip="true">Star store</div><div data-contrast-skip="true">Brand: Test</div></div></div></div></div><div id="badges" style="height:20px"><div><div id="brand" data-contrast-skip="true">Marca: Test</div><div data-contrast-skip="true">Marca: Test</div></div></div>')
   .replace('</button></div></div></div></div></div></div>','</button></div></div></div><div id="more" role="button" tabindex="0">Ver más</div></div></div></div>');
  for(const [route,lang] of [["/mx","es"],["/","en"],["/us/index.html","en"]]){
    await navigate(route,lang==="es"?homeHtml:homeHtml.replace("Anuncio","Ad"),lang);
    for(const s of homeOut)assert.equal(await p.locator(s).first().boundingBox(),null,route+" "+s);
    for(const s of homeIn)assert.ok(await p.locator(s).first().isVisible(),route+" keeps "+s);
    assert.match(await p.locator("[data-mtu-part=mtu-card] [data-type=price]").innerText(),/100\.50/);
  }
  // A late campaign stays out. An alert or a form is always shown, without its neighbours.
  await p.evaluate(()=>{const m=document.querySelector("main");m.insertAdjacentHTML("beforeend",'<div id="late">Flash sale</div>');
    m.firstElementChild.insertAdjacentHTML("beforeend",'<div id="notice" role="alert">Service interruption</div><form id="ask"><input></form>')});
  await frame(p);
  assert.equal(await p.locator("#late").isVisible(),false);
  for(const s of ["#notice","#ask"])assert.ok(await p.locator(s).isVisible(),s);
  for(const s of homeOut)assert.equal(await p.locator(s).first().boundingBox(),null,"next to an alert "+s);
  await clean(false);
  for(const s of ["#green","#warning","#sales","#later","#adSlot","#foot","#wheel1","#late","#shortcut","#star"])assert.ok(await p.locator(s).isVisible(),"restored "+s);
  assert.equal(await count("[data-mtu-part]"),0);
  await clean(true);
  // The wheel also goes from other cleaned pages, and stays on excluded ones.
  await navigate("/mx/wheel-g-3.html",product(cases[0]),"es");assert.equal(await p.locator("#wheel1").isVisible(),false);
  await navigate("/mx/checkout.html",product(cases[0]),"es");assert.ok(await p.locator("#wheel1").isVisible());
  await p.evaluate(()=>{document.querySelector("#wheelBox").remove();document.querySelector("#foot").remove()});
  await navigate("/mx",exploreHtml,"es");
 await p.evaluate(()=>{const nav=document.querySelector('#mainHeader [role=navigation]');nav.style.borderTop="1px solid green";nav.insertAdjacentHTML("beforeend",'<a id="homeHelp" href="#">Ayuda</a>')});
 await frame(p);
 assert.equal(await p.locator("#homeHelp > [data-mtu-glyph]").evaluate(n=>getComputedStyle(n).fill),"none");
 assert.equal(await p.locator("#mainHeader [role=navigation]").evaluate(n=>getComputedStyle(n).borderTopColor),"rgba(0, 0, 0, 0)");
 await p.evaluate(()=>{document.querySelector("#homeHelp").remove();document.querySelector('#mainHeader [role=navigation]').style.borderTop=""});
 console.log("PASS home header and products, coupon wheel, late blocks, alerts, forms and restore");
 // The packaged scripts also run before body insertion with delayed settings.
 // Three-mode builds left mtuPreferences behind. Page scripts only read it.
 const start=async(stored,path,body)=>{
   const early=await browser.newPage();
   early.setDefaultTimeout(4000);
   await early.route("**/*",r=>r.fulfill({contentType:"text/html",body}));
   await early.addInitScript({content:'window.chrome={storage:{local:{get:async()=>{'+(stored?'return '+JSON.stringify(stored):'throw Error("fixture")')+'}},onChanged:{addListener(){}}}};\n'+
     manifest.content_scripts[0].js.map(read).join("\n")});
   await early.goto("https://fixture.invalid"+path);
   await frame(early);
   return early;
 };
 const shell=inner=>'<!doctype html><html lang="en"><body><div id="main"><main role="main">'+inner+'</main></div></body></html>';
 for(const [stored,on] of [
   [{},true],[{mtuPreferences:{mode:"original",similar:true}},false],[{mtuPreferences:{mode:"light",similar:false}},true],
   [{mtuPreferences:{mode:"focus",similar:true}},true],[{mtuPreferences:{mode:"garbage"}},true],
   [{mtuEnabled:false,mtuPreferences:{mode:"focus"}},false],[{mtuEnabled:true,mtuPreferences:{mode:"original"}},true],
   [{mtuEnabled:"no"},true],[null,false]
 ]){
   const early=await start(stored,"/us/test-g-9.html",shell(product(cases[1])));
   assert.equal(await early.locator("[data-mtu-clean]").count(),on?1:0,JSON.stringify(stored));
   assert.equal(await early.locator("[data-mtu-pending]").count(),0,"cover removed "+JSON.stringify(stored));
   await early.close();
 }
 console.log("PASS early startup, new install and migration from three modes");
 // Anonymized from two saved Temu Mexico product pages.
 const slide=(value,button)=>'<li>'+(button?'<div role="button" tabindex="0" aria-label="'+value+'">':'<div>')+'<div translate="no"><span aria-hidden="true" data-type="100"></span><span data-type="0">'+value+'</span></div></div></li>';
 const benefits=`<div id="benefits" style="max-height:100px"><div><div><div style="background-color:#FB7701;height:40px"></div></div><span><img alt="" aria-hidden="true"></span>
 <div style="background-color:#FB7701"><div data-splide="{}" role="region"><div><div role="button" aria-label="Previous slide"></div></div><div aria-live="polite"><ul>${slide("Envío gratis")}${slide("MX$35.00 de crédito por retraso",true)}</ul></div></div></div></div></div>`;
 const flash=`<div id="flash" style="background-color:#FB7701"><div style="height:36px"><div><img alt="" data-cui-image="1" aria-hidden="true"><div><div><div translate="no"><span data-type="0">Oferta relámpago</span></div></div>
 <div><div></div><div aria-hidden="true"><div><span dir="ltr" role="timer" aria-live="off"><span>05</span><span>:</span><span>08</span><span>:</span><span>53</span><span>:</span><span>45</span></span></div><span>Termina en</span><img alt="" aria-hidden="true"></div>
 <span>Termina el 30 dic a las 11:59 pm</span></div></div></div></div></div>`;
 const seller=`<div><div id="official"><div role="button" tabindex="0" data-aria-enter="1" data-contrast-skip="true"><img alt="" aria-hidden="true"><div><div><div translate="no"><span data-type="0">Tienda oficial de TEST · Garantía de calidad</span></div></div></div></div></div>
 <div><div><div id="sold"><span>150K+ ventas</span><div aria-hidden="true"></div></div><a id="shop" tabindex="0" href="https://www.temu.com/mall.html" aria-label="Vendido por comerciante Test"><div><span aria-hidden="true">Vendido por comerciante</span><div><img alt="Test"></div><div id="star" role="button" tabindex="0" style="--mall-tag-bg-start-color:#6F3D91"><img alt="Vendedor estrella" aria-hidden="true"><span>Vendedor estrella</span></div></div></a></div></div>
 <div id="top" role="button" tabindex="0" aria-label="#2 ARTÍCULO MÁS VENDIDO en Cinta"><div aria-hidden="true">#2 ARTÍCULO MÁS VENDIDO en Cinta</div><span role="button" tabindex="0" aria-label="Más información"></span></div></div>`;
 const storeCard='<div id="store" role="button" tabindex="0" style="background-color:#261c1b"><img alt="Test"><span>TEST Tienda oficial</span></div>';
 const busy=product(cases[0]).replace('<h1>',benefits+'<h1>').replace('</h1>','</h1>'+seller)
   .replace('<button role="button">Envío gratis','<button role="button" aria-label="Envío gratis para este artículo">Envío gratis')
   .replace('<span>+ tax</span>','<span>+ tax</span><div id="limited" translate="no"><span>75% OFF tiempo limitado</span></div>')
   .replace('<select id="color">',flash+'<div><button id="primary">Añadir al carrito</button></div><select id="color">')
   .replace('Agregar al carrito · 15% OFF','¡Ahora -59%! ¡Agregar al carrito! La entrega más rápida es en 7 días hábiles')
   .replace('<div role="radiogroup">',reviewHtml+storeCard+detailsHtml+'<div role="radiogroup">');
 await navigate("/mx/busy-g-41.html",busy,"es");
 await p.evaluate(()=>{const bar=document.createElement("div");bar.id="mainToolbar";bar.setAttribute("role","toolbar");
   bar.innerHTML='<div role="button">Mensajes</div><div id="bg-chat-popup-container" style="height:1px"></div>';document.querySelector("#main_scale").append(bar);
   // The real purchase panel lives inside the left column.
   document.querySelector("#leftContent").append(document.querySelector("#rightContent"))});
 await frame(p);
 const noise=["#benefits","#flash","#official","#sold","#star","#top","#limited","#buy","#store","#mainToolbar"];
 for(const s of noise)assert.equal((await p.locator(s).boundingBox())?.height||0,0,"left on screen "+s);
 for(const s of ["#primary","#selectCount","#shop",'[data-mtu-part="mx-price"]','[data-mtu-part="mx-minimum"]',"#reviewContent","#goodsDetail"])assert.ok(await p.locator(s).isVisible(),s);
 const reserved=()=>p.locator("#leftContent").evaluate(n=>parseFloat(getComputedStyle(n).minHeight)>=innerHeight);
 assert.equal(await reserved(),true,"room for the purchase panel above the footer");
 await p.selectOption("#size","M");
 await clean(false);
 assert.equal(await reserved(),false);
 for(const s of noise)assert.ok(await p.locator(s).isVisible(),"restored "+s);
 await clean(true);assert.equal(await p.inputValue("#size"),"M");
 // Conditions in the same places stay readable, without campaign colors.
 await p.evaluate(()=>{
   document.querySelector("#benefits li [data-type='0']").textContent="Envío gratis desde MX$300";
   document.querySelector("#official [data-type='0']").textContent="Cupón MX$20 con mínimo de MX$200";
   document.querySelector("#flash [data-type='0']").textContent="Preventa, entrega en febrero";
   document.querySelector("#bg-chat-popup-container").append("Chat");
 });
 await frame(p);
 for(const s of ["#benefits","#official","#flash","#mainToolbar"])assert.ok(await p.locator(s).isVisible(),"condition kept "+s);
 assert.equal(await p.locator("#benefits li span").first().evaluate(n=>getComputedStyle(n.closest("[style*=background-color]")).backgroundColor),"rgba(0, 0, 0, 0)");
 await p.evaluate(()=>document.querySelector("#primary").disabled=true);
 await frame(p);assert.ok(await p.locator("#buy").isVisible(),"last working purchase action");
 await p.evaluate(()=>document.querySelector("#mainToolbar").remove());
 console.log("PASS saved page patterns, flash sale, badges, duplicate action, store card, conditions and restore");
 // Anonymized from a third saved page: shipped by the seller, buy now, other badges.
 const chip=(id,value)=>'<div id="'+id+'" translate="no" role="button" tabindex="0" style="background:#0B8000"><span data-type="0" style="color:#FFFFFF">'+value+'</span></div>';
 const direct=product(cases[0]).replace('<h1>',benefits.replace('id="benefits"','id="threshold"').replace(/<ul>.*<\/ul>/s,'<ul>'+slide("Envío gratis en pedidos superiores a MX$299 de este vendedor",true)+'</ul>')+'<h1>'+chip("duty","Sin impuestos de importación")+chip("speed","Almacén local - Entrega más rápida: 1 DÍA HÁBIL")+chip("other","Texto nuevo de Temu"))
   .replace('</h1>','</h1><div id="rank" role="button" tabindex="0" aria-label="#20 MEJOR CALIFICADO en Iluminación">#20 MEJOR CALIFICADO</div>')
   .replace('<input id="selectCount" value="1">','<div id="sku"><div><span id="qty">Cant.</span><div><input id="selectCount" value="1"></div></div><div><div data-id="button"><div id="now" role="button" tabindex="0">Comprar ahora</div></div></div></div>')
   .replace('<div><div data-id="button"><button role="button" id="buy">Agregar al carrito · 15% OFF</button></div></div>','<div><div data-id="button"><div id="add" role="button" tabindex="0" style="background-color: rgb(255, 255, 255);"><span>Añadir al carrito</span></div></div><div data-id="button"><div id="urgent" role="button" tabindex="0">¡Ahora -87%! ¡Comprar ahora!</div></div></div>')
   .replace('<button role="button">Envío gratis</button>','<div id="sender" role="button" tabindex="0" aria-label="Enviado por este vendedor" style="color:#0B8000"><h2><span style="color:#0B8000">Enviado por este vendedor</span></h2></div><div id="rate" role="button" tabindex="0" aria-label="">Estándar: MX$30.00 o GRATIS (si pides más de MX$299.00). Sin cargos por importación</div>');
 await navigate("/mx/direct-g-42.html",direct,"es");
 const seen=async s=>((await p.locator(s).boundingBox())?.height||0)>0;
 const css=(s,k)=>p.locator(s).evaluate((n,k)=>getComputedStyle(n)[k],k);
 const extra=["#threshold","#duty","#rank","#urgent"];
 for(const s of extra)assert.equal(await seen(s),false,"left on screen "+s);
 for(const s of ["#now","#add","#other","#rate","#sender","#selectCount"])assert.ok(await seen(s),s);
 assert.equal(await p.locator("#sku").getAttribute("data-mtu-part"),"mx-sku-row");
 assert.equal(await css("#qty","whiteSpace"),"nowrap");
 assert.equal(await p.locator("#speed > [data-mtu-glyph]").count(),1);
 assert.equal(await css("#other","backgroundColor"),"rgba(0, 0, 0, 0)");
 assert.equal(await css("#sender h2 span","color"),"rgb(32, 32, 31)");
 assert.equal(await css("#add","backgroundColor"),"rgb(255, 255, 255)");
 assert.equal(await css("#add span","color"),"rgb(32, 32, 31)");
 await clean(false);
 for(const s of [...extra,"#speed"])assert.ok(await seen(s),"restored "+s);
 assert.equal(await css("#other","backgroundColor"),"rgb(11, 128, 0)");
 await clean(true);
 // A threshold not stated below stays. So does a ranking badge with a coupon.
 await p.evaluate(()=>{
   document.querySelector("#rate").textContent="Estándar: MX$30.00 o GRATIS (si pides más de MX$499.00)";
   const rank=document.querySelector("#rank");rank.textContent="#20 Cupón MX$50";
   for(const id of ["now","add"])document.getElementById(id).setAttribute("aria-disabled","true");
 });
 await frame(p);
 for(const s of ["#threshold","#duty","#rank","#urgent"])assert.ok(await seen(s),"kept "+s);
 console.log("PASS seller shipped page, buy now, unknown badges, repeated threshold and restore");
 // Anonymized from a fifth saved page: other wording for the ranking, the discount and the purchase.
 const buyRow=(first,second)=>'<div id="buyRow"><div data-id="button"><div id="add" role="button" tabindex="0" style="background-color: rgb(255, 255, 255);"><span></span><div><span>'+first+'</span></div></div></div><div data-id="button"><div id="push" role="button" tabindex="0"><span></span><div><div translate="no"><img alt="" aria-hidden="true"><span>'+second+'</span></div><div>La entrega más rápida es en 2 días</div></div></div></div></div>';
 const plainRank=value=>'<div id="sellerBox"><div></div><div><a id="mall" href="/mall.html" aria-label="Vendido por X">Vendido por X</a><div id="score" role="button" tabindex="0">4.8</div></div><div id="ranking"><div><span style="background-color:#FFF3DF"><div><img alt=""></div><span>'+value+'</span><div><img alt=""></div></span><span>de este vendedor</span></div></div></div>';
 const tag=(id,value)=>'<div id="'+id+'" translate="no" style="border-color:#FB7701"><span>'+value+'</span><span data-type="0" aria-hidden="true" style="color:#FB7701">'+value+'</span></div>';
 const jump=({rank="#9 Más vendidos",off="6% OFF últimos 2 días",add="Añadir al carrito",push="¡Ahora -6%! ¡Comprar ahora!",free="Envío gratis de este vendedor"}={})=>product(cases[0])
   .replace('<h1>',benefits.replace('id="benefits"','id="strip"').replace(/<ul>.*<\/ul>/s,'<ul>'+slide("Envío gratis",true)+slide("MX$35.00 de crédito por retraso")+'</ul>')+'<h1>'+chip("local","Almacén local"))
   .replace('</h1>','</h1>'+plainRank(rank)).replace('<span>+ tax</span>','<span>+ tax</span>'+tag("off",off))
   .replace('<select id="color">','<div id="hot" role="radio" aria-checked="true" tabindex="0"><span id="flame" aria-hidden="true"><svg width="9" height="9" style="fill:#FB7701"></svg></span><span>8500A</span></div><select id="color">')
   .replace('<div><div data-id="button"><button role="button" id="buy">Agregar al carrito · 15% OFF</button></div></div>',buyRow(add,push))
   .replace('<button role="button">Envío gratis</button>','<div id="sender" role="button" tabindex="0" aria-label="'+free+'"><h2>'+free+'</h2></div>');
 let jid=300;const jumpTo=(o,lang="es")=>navigate("/mx/jump-g-"+(jid++)+".html",jump(o),lang);
 await jumpTo();
 const pushed=["#strip","#local","#ranking","#off","#flame","#push > div"];
 const buyLabel=()=>p.evaluate(()=>getComputedStyle(document.querySelector("#push"),"::after").content.replaceAll('"',""));
 for(const s of pushed)assert.equal(await seen(s),false,"left on product "+s);
 for(const s of ["#mall","#score","#hot","#add","#sender","#selectCount","#goods_price","[data-mtu-details]"])assert.ok(await seen(s),"product keeps "+s);
 // Buying stays possible. Only the slogan around the native action goes.
 assert.ok(await seen("#push"),"buy now stays");assert.equal(await buyLabel(),"Comprar ahora");
 assert.equal(await css("#push","backgroundColor"),"rgb(32, 32, 31)");
 await p.evaluate(()=>{window.bought=0;window.pushNode=document.querySelector("#push");pushNode.addEventListener("click",()=>bought++)});
 await p.locator("#push").click();assert.equal(await p.evaluate(()=>bought),1);
 // Temu adds the slogan once an option is chosen. The button must not move or change.
 const pushBox=await p.locator("#push").boundingBox();
 await p.evaluate(()=>{pushNode.querySelector("[translate] span").textContent="Comprar ahora"});await frame(p);await frame(p);
 assert.ok(await seen("#push"));assert.equal(await buyLabel(),"Comprar ahora");assert.deepEqual(await p.locator("#push").boundingBox(),pushBox);
 await p.evaluate(()=>{pushNode.querySelector("[translate] span").textContent="¡Ahora -18%! ¡Comprar ahora!"});await frame(p);await frame(p);
 assert.ok(await seen("#push"));assert.equal(await buyLabel(),"Comprar ahora");assert.deepEqual(await p.locator("#push").boundingBox(),pushBox);
 // After adding, Temu turns the button into a stepper. Its icons must show on the dark button.
 await p.evaluate(()=>{const row=document.querySelector("#buyRow"),step=document.createElement("div");step.dataset.id="button";step.id="stepper";
   step.innerHTML='<div role="button" tabindex="0" aria-label="aumentar cantidad"><svg id="plus" width="16" height="16"><path d="M0 0h16v16H0z"></path></svg></div>';
   const host=row.closest('[data-id="module"]')?row:document.querySelector('[data-mtu-part="mx-panel"] [data-id="module"]');host.append(step)});await frame(p);await frame(p);
 const plus=await p.evaluate(()=>{const n=document.querySelector("#plus"),b=n.parentElement;return [b.dataset.mtuPart||"",getComputedStyle(n).fill,getComputedStyle(b).backgroundColor]});
 assert.ok(plus[0].startsWith("mx-buy"),"stepper "+plus);assert.notEqual(plus[1],plus[2],"stepper icon "+plus);
 await p.evaluate(()=>document.querySelector("#stepper").remove());await frame(p);await frame(p);
 // A delivery line that is not a plain estimate is a condition.
 await p.evaluate(()=>{pushNode.querySelector("[translate]").nextElementSibling.textContent="Entrega no disponible en tu zona"});await frame(p);await frame(p);
 assert.ok(await seen("#push > div"),"unknown delivery line");
 await p.evaluate(()=>{pushNode.querySelector("[translate]").nextElementSibling.textContent="La entrega más rápida es en 2 días"});await frame(p);await frame(p);
 await p.locator("[data-mtu-details]").click();assert.ok(await seen("#off"),"discount one click away");
 await clean(false);for(const s of pushed)assert.ok(await seen(s),"restored "+s);
 assert.equal(await count("[data-mtu-part]"),0);await clean(true);
 // Other wordings of the same three things.
 for(const o of [{rank:"Mejor calificado",off:"-59% solo hoy",push:"¡Último día! ¡Comprar ahora!"},{rank:"#3 BEST-SELLING ITEM",off:"20% off last day",add:"Add to cart",push:"Now -20%! Buy now!",lang:"en"},
   {rank:"#4 Meilleure vente",off:"-20% dernier jour",add:"Ajouter au panier",push:"Dernier jour ! Acheter maintenant",lang:"fr"}]){
   await jumpTo(o,o.lang);for(const s of ["#ranking","#off","#push > div"])assert.equal(await seen(s),false,JSON.stringify(o)+s);for(const s of ["#add","#push"])assert.ok(await seen(s));
   assert.equal(await buyLabel(),{en:"Buy now",fr:"Acheter maintenant"}[o.lang]||"Comprar ahora");
 }
 // Conditions, a plain purchase and a payment method are never treated as slogans.
 await jumpTo({rank:"#9 Cupón MX$50",off:"20% OFF en tu primer pedido",push:"Comprar ahora"});
 for(const s of ["#ranking","#off","#push","#add"])assert.ok(await seen(s),"condition kept "+s);
 await jumpTo({push:"Comprar ahora con PayPal"});assert.ok(await seen("#push"));
 await jumpTo({push:"¡Ahora -6% con cupón! ¡Comprar ahora!"});assert.ok(await seen("#push > div"));
 // Unknown wording always stays: payment, financing, stock, returns, eligibility, taxes.
 for(const o of [
   {rank:"¡Casi agotado!",off:"10% OFF al comprar 2",push:"Comprar ahora con PayPal y ahorra 5%"},
   {rank:"Solo quedan 2",off:"16% IVA no incluido",push:"¡Comprar ahora! Queda la última pieza"},
   {rank:"No admite devoluciones",off:"15% OFF para nuevos usuarios",push:"Comprar ahora, paga después al 0% de interés"},
   {rank:"Preventa",off:"100% algodón",push:"Comprar ahora con PayPal, recibe hoy"},
   {rank:'#9 Más vendidos</span><span role="button" tabindex="0">Seguir',off:"5% OFF pagando con PayPal",push:"¡Ahora -6%! ¡Comprar ahora!</span><span>Paga con PayPal"},
   {rank:"Only 2 left",off:"10% off when you buy 2",add:"Add to cart",push:"Buy now with iDEAL",lang:"en"},
   {rank:"Pre-order",off:"8% sales tax not included",add:"Add to cart",push:"Buy now at wholesale price",lang:"en"},
   {rank:"Retours refusés",off:"10% de réduction dès 2 articles",add:"Ajouter au panier",push:"Acheter maintenant avec PayPal, -5%",lang:"fr"}]){
   await jumpTo(o,o.lang);for(const s of ["#ranking","#off","#push > div","#add"])assert.ok(await seen(s),"unknown wording kept "+s+JSON.stringify(o));
 }
 for(const free of ["Envío gratis en tu primer pedido","Envío gratis no disponible"]){await jumpTo({free});assert.ok(await seen("#strip"),free);}
 // Buying does not depend on whether adding is possible.
 await jumpTo();await p.evaluate(()=>document.querySelector("#add").setAttribute("aria-disabled","true"));
 await frame(p);await frame(p);assert.ok(await seen("#push"),"purchase stays possible");
 await p.evaluate(()=>document.querySelector("#add").removeAttribute("aria-disabled"));
 await frame(p);await frame(p);for(const s of ["#add","#push"])assert.ok(await seen(s));assert.equal(await seen("#push > div"),false);
 console.log("PASS ranking, discount and purchase slogans in any wording, conditions, way out and restore");
 // Anonymized from a fourth saved page: two native actions for the same cart.
 const pair=(first,second)=>product(cases[0])
   .replace('<input id="selectCount" value="1">','<div id="sku"><div><span>Cant.</span><div><input id="selectCount" value="1"></div></div><div><div data-id="button"><div id="one" role="button" tabindex="0"><span></span><span><div>'+first+'</div></span></div></div></div></div>')
   .replace('<div><div data-id="button"><button role="button" id="buy">Agregar al carrito · 15% OFF</button></div></div>','<div id="row"><div><div data-id="button"><div id="two" role="button" tabindex="0"><span></span><div><div>'+second+'</div></div></div></div></div></div>');
 const eta="</div><div>La entrega más rápida es en 7 días hábiles";
 let id=60;
 for(const [first,second,lang="es"] of [["Añadir al carrito","Añadir al carrito"+eta],["Añadir al carrito","Añadir al carrito"],["Agregar al carrito","¡Añadir al carrito!"],
   ["Añadir al carrito","Añadir al carrito</div><div>MX$123.45"],["Add to cart","Add to cart</div><div>Arrives in 3 days","en"],["In den Warenkorb","In den Warenkorb</div><div>Lieferung morgen","de"],
   ["Dodaj do koszyka","Dodaj do koszyka</div><div>Dostawa jutro","pl"]]){
   await navigate("/mx/pair-g-"+(id++)+".html",pair(first,second),lang);
   assert.ok(await seen("#one"),"first action "+first);
   assert.equal(await seen("#two"),false,"second action "+second);
   assert.equal(await seen("#row"),false,"empty row "+second);
   await clean(false);assert.ok(await seen("#one") && await seen("#two"));await clean(true);
 }
 // Different actions or terms are not duplicates.
 for(const second of ["Comprar ahora","Añadir al carrito</div><div>Con cupón","Añadir al carrito</div><div>Mínimo MX$160","Añadir al carrito</div><div>2 piezas","Añadir al carrito</div><div>MX$99.00"]){
   await navigate("/mx/pair-g-"+(id++)+".html",pair("Añadir al carrito",second),"es");
   assert.ok(await seen("#one") && await seen("#two"),"kept "+second);
 }
 // One action in every state, on the same nodes, each reaching its own listener.
 await navigate("/mx/pair-g-"+(id++)+".html",pair("Añadir al carrito","Añadir al carrito"+eta),"es");
 await p.evaluate(()=>{window.one=document.querySelector("#one");window.two=document.querySelector("#two");window.hits=[];for(const n of [one,two])n.addEventListener("click",()=>hits.push(n.id))});
 await p.locator("#one").click();
 const state=async(change)=>{await p.evaluate(change);await frame(p);await frame(p);return [await seen("#one"),await seen("#two")];};
 assert.deepEqual(await state(()=>one.setAttribute("aria-busy","true")),[true,false],"busy");
 assert.deepEqual(await state(()=>one.removeAttribute("aria-busy")),[true,false]);
 assert.deepEqual(await state(()=>{one.setAttribute("aria-disabled","true");two.setAttribute("aria-disabled","true")}),[true,false],"both disabled");
 assert.deepEqual(await state(()=>two.removeAttribute("aria-disabled")),[true,true],"only the second works");
 assert.deepEqual(await state(()=>one.removeAttribute("aria-disabled")),[true,false]);
 assert.deepEqual(await state(()=>one.closest("[data-id]").parentElement.style.display="none"),[false,true],"first hidden by the store");
 await p.locator("#two").click();
 await p.evaluate(()=>two.blur());
 assert.deepEqual(await state(()=>one.closest("[data-id]").parentElement.style.display=""),[true,false]);
 assert.deepEqual(await p.evaluate(()=>hits),["one","two"]);
 assert.ok(await p.evaluate(()=>one===document.querySelector("#one")&&two===document.querySelector("#two")));
 console.log("PASS one cart action, languages, other terms, busy, disabled, hidden and restore");
 // Anonymized from a saved search page: nested main landmarks and h2 titles.
 const result=(id,{ad="",tag="MEJOR CALIFICADO en Iluminación",badge="Vendedor estrella",urgent="Último día"}={})=>`<div class="cell" id="cell-${id}"><div><div role="group" aria-label=""><div data-tooltip="goodContainer-${id}">
 <div><div data-tooltip="goodName-${id}"><a href="/mx/x-g-${id}.html"><h2 aria-label="Producto"><div><div class="pick"><span>Selección destacada</span></div><div class="local" role="button" tabindex="0" style="color:#0B8000"><span>Almacén local</span></div></div><span>Producto</span></h2></a></div><div data-tooltip="goodsImage-${id}">${ad?"<div>"+ad+"</div>":""}<img alt="x"></div></div>
 <div><div data-sales="true"><div><div><span>MX$57.23</span><div aria-hidden="true" data-type="price" style="color:#FB7701"><span style="color:#FB7701">MX$</span><span>57.23</span></div></div><div data-type="priceText"><span style="color:#FB7701">${urgent}</span></div><div data-type="frontMarketPrice"><span>211.80</span></div></div><div><div><div data-type="saleTips"><div></div><span><span>3.4K+</span><span>ventas</span><span>3.4K+ventas</span></span></div></div></div></div><div><div class="cart" aria-label="Añadir al carrito" data-type="goodsCart" tabindex="0" role="button">+</div></div></div>
 <div data-active="0"><div data-active="1" data-tag-text="${tag}"><div tabindex="0" role="button"><span>${tag}</span></div></div></div>
 <div><div><div role="region"><div role="img" aria-label="4.8 de cinco estrellas">*****</div></div></div><div data-type="commentBenefit"><div style="color:#FB7701">96% positivo</div><span style="color:#FB7701">(335)</span></div></div>
 <div class="star"><div><div data-contrast-skip="true"><div style="background:purple"><span style="color:#FFFFFF">${badge}</span></div></div></div></div>
 <div class="arrives" style="color:#0B8000"><span>Llega en 2+ DÍAS HÁBILES</span></div></div></div></div></div>`;
 const filter=(id,value,attrs="")=>'<li role="group" aria-roledescription="slide"><h4><div id="'+id+'" tabindex="0" role="button" '+attrs+'>'+value+'</div></h4></li>';
 await navigate("/mx/search_result.html",`<div><ul>${filter("sort","Ordenar por: Relevancia",'aria-haspopup="true"')}${filter("today","Ofertas que terminan hoy")}${filter("color2","Color",'aria-haspopup="true"')}</ul></div>
 <div><div role="main"><div><div role="region">${result(1)}${result(2,{ad:"Anuncio"})}${result(3,{tag:"QUEDA(N) 111",badge:"Marca: Test",urgent:"Con cupón"})}${result(4,{tag:"#5 ARTÍCULO MÁS VENDIDO en Despensa"})}</div>
 <div role="region"><div role="link"><div id="more" aria-label="Ver más artículos" tabindex="0" role="button"><span></span><span>Ver más</span></div></div></div></div></div></div>`,"es");
 assert.equal(await count("[data-mtu-clean]"),1);assert.equal(await count('[data-mtu-part="mtu-card"]'),3);
 const gone=["#cell-2","#today","#cell-1 .pick","#cell-1 .local","#cell-1 [data-type=priceText]","#cell-1 [data-type=saleTips]","#cell-1 [data-tag-text]","#cell-1 .star","#cell-1 [data-type=commentBenefit] > div","#cell-4 [data-tag-text]"];
 for(const s of gone)assert.equal(await seen(s),false,"left in results "+s);
 for(const s of ["#sort","#color2","#more","#cell-1 .cart","#cell-1 [data-type=price]","#cell-1 [data-type=frontMarketPrice]","#cell-1 [role=img]","#cell-1 .arrives","#cell-3 [data-tag-text]","#cell-3 [data-contrast-skip]","#cell-3 [data-type=priceText]"])assert.ok(await seen(s),s);
 assert.equal(await css("#cell-1 [data-type=price] > span:first-child","color"),"rgb(32, 32, 31)");
 assert.equal(await css("#cell-3 [data-contrast-skip] span","color"),"rgb(85, 85, 82)");
 assert.equal(await css("#more","backgroundColor"),"rgb(32, 32, 31)");
 assert.ok((await p.locator("#cell-1 [data-type=price]").boundingBox()).x<(await p.locator("#cell-1 [data-type=frontMarketPrice]").boundingBox()).x);
 await p.evaluate(()=>{const h=document.querySelector("#mainHeader"),w=document.createElement("div");w.id="fixedHeader";w.style.position="fixed";w.append(...h.childNodes);h.append(w)});
 for(const [width,height] of [[768,"119px"],[1280,"65px"]]){await p.setViewportSize({width,height:900});await frame(p);assert.equal(await css("#mainHeader","height"),height,"header "+width);}
 await p.evaluate(()=>{const w=document.querySelector("#fixedHeader");w.replaceWith(...w.childNodes)});await frame(p);
 // Results added by "show more", and a card reused for another product.
 await p.evaluate(html=>document.querySelector("#cell-4").insertAdjacentHTML("afterend",html),result(5)+result(6,{ad:"Anuncio"}));
 await frame(p);
 assert.equal(await seen("#cell-6"),false);assert.ok(await seen("#cell-5 .cart"));assert.equal(await seen("#cell-5 .star"),false);
 await p.evaluate(()=>document.querySelector("#cell-1 [data-type=priceText] span").textContent="Preventa");
 await frame(p);assert.ok(await seen("#cell-1 [data-type=priceText]"));
 await clean(false);for(const s of gone.slice(0,4))assert.ok(await seen(s),"restored "+s);
 assert.equal(await count("[data-mtu-part],[data-mtu-glyph]"),0);
 await clean(true);
 console.log("PASS search results, nested landmarks, ads, badges, filters, late cards and restore");
 // Temu stacks several tags in one short row and slides them. Stock must not blink.
 const slides=(id,list)=>'<div id="row'+id+'" data-active="1" style="height:18px;overflow:hidden">'+list.map(([tagId,value],i)=>'<div class="t'+i+'" data-active="0" data-tag-id="'+tagId+'" data-tag-text="'+value+'" style="height:18px;transition:all .3s;opacity:'+(i?1:0)+';transform:translateY(-18px)"><div role="button" tabindex="0">'+value+'</div></div>').join("<br>")+'</div>';
 await navigate("/mx/search_result.html?q=rows",'<div role="main"><div>'+[1,2,3,4,5].map(i=>result(i)).join("")+'</div></div>',"es");
 await p.evaluate(rows=>rows.forEach((html,i)=>{document.querySelector("#cell-"+(i+1)+" [data-active]").outerHTML=html}),[
   slides(1,[["91004","QUEDA(N) 13"],["91020","MÁS RECOMPRADOS en Iluminación"],["91004","QUEDA(N) 13"]]),
   slides(2,[["91020","Beliebteste Artikel in Lampen"]]),
   slides(3,[["91020","Cupón para nuevos usuarios"],["91020","Nur noch 2 left"]]),
   slides(4,[["91004","QUEDA(N) 2"],["91020","MEJOR CALIFICADO en X"],["7","Enviado desde el extranjero"]]),
   slides(5,[["7","MÁS RECOMPRADOS en Iluminación"]])]);
 await frame(p);await frame(p);
 const steady=async()=>{const [row,item]=[await p.locator("#row1").boundingBox(),await p.locator("#row1 .t0").boundingBox()];return Math.abs(row.y-item.y)<1&&await css("#row1 .t0","opacity")==="1"};
 assert.ok(await steady(),"stock pinned");
 for(const s of ["#row1 .t1","#row1 .t2","#row2 .t0","#row5 .t0"])assert.equal(await seen(s),false,"tag left "+s);
 for(const s of ["#row3 .t0","#row3 .t1","#row4 .t2"])assert.ok(await seen(s),"unknown tag kept "+s);
 assert.equal(await count("#row4 [data-mtu-part=mtu-tag]"),0,"two different tags keep the native rotation");
 await p.evaluate(()=>{const n=document.querySelector("#row1 .t0");n.style.opacity="0";n.style.transform="translateY(18px)";n.setAttribute("inert","true")});await frame(p);
 assert.ok(await steady(),"stock stays while Temu rotates");
 await p.evaluate(()=>document.querySelector("#row1 .t1").remove());await frame(p);await frame(p);
 assert.equal(await count("#row1 [data-mtu-part]"),0,"nothing to pin once the promotion leaves");
 await clean(false);assert.equal(await count("[data-mtu-part]"),0);await clean(true);
 console.log("PASS rotating tags, steady stock, repurchase badge, unknown tags and restore");
 // Cart sidebar, from the structure of the saved pages and the store's own component.
 const cart=`<div id="mainSidebar" style="position:fixed;right:0;top:0;width:201px;height:100vh"><div>
 <div id="cartHead" role="button" tabindex="0" aria-label="1 artículo en tu carrito"><div style="background:#C10404"><img alt="image" aria-hidden="true"><div><svg style="fill:#FFFFFF;color:#FFFFFF" viewBox="0 0 9 9"></svg><div style="color:#FFFFFF">Subtotal</div></div></div></div>
 <div><div role="group" tabindex="0" aria-label="Subtotal MX$47.43"><div><span><div id="cartTotal" aria-hidden="true" style="color:#FB7701"><div>4</div></div></span></div></div></div>
 <div id="cartBand" style="background:#fff3e7"><div><div><span style="color:#000">Te faltan MX$20 para envío gratis</span></div></div></div>
 <div><div id="SidebarCheckout" role="button" tabindex="0" aria-label="Mín. de MX$160 para hacer el pedido" style="background-color:rgb(251, 119, 1);width:172px;height:42px;overflow:hidden"><span style="position:absolute"></span><span><div id="cartMin" style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis"><span style="color:rgb(255, 255, 255)">Mín. de MX$160 para hacer el pedido</span></div></span></div><span></span><div id="cartGo" role="button" tabindex="0" style="width:172px"><span></span><div>Ir al carrito</div></div></div>
 <div></div><div><div><span id="cartAll" style="display:inline-block;width:20px;height:20px" role="radio" tabindex="0" aria-checked="true"></span><span>Seleccionar todo (1)</span></div>
 <div><div><div data-tooltip="layout-sidebarlist-1"><div role="button" tabindex="0"><img alt="x"></div></div><div><div id="cartStock" style="background-color:rgba(0,0,0,.6);max-width:130px"><span><div role="group" tabindex="0" aria-label="104 disponible(s)"><span style="color:#FFFFFF">104 disponible(s)</span></div></span></div></div><span role="radio" aria-checked="true"></span></div>
 <div><div><span id="cartPrice" style="color:#FB7701">47.43</span></div></div><div><select id="cartQty"><option>1</option><option>2</option></select></div></div></div></div></div>`;
 await navigate("/mx/side-g-90.html",pair("Añadir al carrito","Añadir al carrito"),"es");
 await p.evaluate(html=>{document.body.insertAdjacentHTML("beforeend",html);window.hits=[];for(const id of ["cartHead","SidebarCheckout","cartGo","cartAll"])document.getElementById(id).addEventListener("click",()=>hits.push(id));
  const side=document.querySelector("#mainSidebar");window.cartBefore=side.innerHTML;},cart);
 await frame(p);
 const dark="rgb(32, 32, 31)",clear="rgba(0, 0, 0, 0)";
 for(const [s,k,v] of [["#cartHead > div","backgroundColor",clear],["#cartHead svg","fill",dark],["#cartTotal","color",dark],["#cartBand","backgroundColor",clear],["#SidebarCheckout","backgroundColor",dark],["#cartMin span","color","rgb(255, 255, 255)"],["#cartStock [role=group] span","color",dark],["#cartPrice","color",dark]])assert.equal(await css(s,k),v,s+" "+k);
 for(const s of ["#cartHead","#cartTotal","#cartBand","#SidebarCheckout","#cartGo","#cartAll","#cartStock","#cartPrice","#cartQty"])assert.ok(await seen(s),"cart keeps "+s);
 assert.ok(await p.evaluate(()=>{const n=document.querySelector("#cartMin"),b=document.querySelector("#SidebarCheckout").getBoundingClientRect(),r=n.getBoundingClientRect();return n.scrollWidth<=n.clientWidth+1&&r.bottom<=b.bottom&&r.top>=b.top;}),"minimum shown in full");
 for(const s of ["#cartHead","#SidebarCheckout","#cartGo","#cartAll"])await p.locator(s).click();
 await p.selectOption("#cartQty","2");
 assert.deepEqual(await p.evaluate(()=>hits),["cartHead","SidebarCheckout","cartGo","cartAll"]);
 assert.ok(await p.evaluate(()=>document.querySelector("#mainSidebar").innerHTML===cartBefore),"cart markup untouched");
 await clean(false);
 assert.equal(await css("#SidebarCheckout","backgroundColor"),"rgb(251, 119, 1)");assert.equal(await css("#cartPrice","color"),"rgb(251, 119, 1)");
 assert.equal(await p.inputValue("#cartQty"),"2");
 await p.evaluate(()=>document.querySelector("#mainSidebar").remove());await clean(true);
 console.log("PASS cart sidebar colors, full minimum, native actions, untouched markup and restore");
 // Anonymized from a saved cart page.
 const bagPage=`<nav aria-label="Ruta de navegación"><ol><li id="bagHome"><a href="#">Inicio</a></li><li><h1 aria-current="page">Carrito</h1></li></ol></nav><div><div><div>
 <div style="position:sticky;top:0"><div id="bagFree" role="button" tabindex="0"><span>Envío gratis</span><span>Increíble</span></div><div id="bagNote" role="button" tabindex="0" style="background:#feefe1"><div><div><span>Te falta </span><span style="color:#FB7701">MX$112.57</span><span> para el pedido mín de MX$160</span></div></div></div></div>
 <div style="position:sticky;top:134px"><span id="bagAll" role="radio" aria-checked="true" tabindex="0" style="display:inline-block;width:20px;height:20px"></span><div id="splide02" role="region"><ul><li role="group"><div role="button" tabindex="0">Todos <i id="bagCount">(1)</i></div></li><li role="group"><div role="button" tabindex="0">Seleccionado <i>(1)</i></div></li></ul></div></div>
 <div id="bagItem"><div role="button" tabindex="0" aria-describedby="x"><div><img alt="x"></div><div id="bagStock"><div style="background-color:rgba(0,0,0,.6)"><div role="group" tabindex="0" aria-label="103 disponible(s)"><span style="color:#FFFFFF">103 disponible(s)</span></div></div></div></div>
 <a href="/goods.html"><span id="bagTax" style="background-color:#0B8000"><span style="color:#FFFFFF">Sin impuesto de importación</span></span>Producto</a><div id="bagRemove" role="button" tabindex="0" aria-label="Eliminar">x</div><div id="bagTimer"><div style="color:#FB7701"><div><span>MX$43.62 DE DTO.</span><span>caduca en</span><span data-countdown="true">11:24:03</span></div></div></div>
 <div><div><span aria-label="MX$47.43"><span id="bagPrice" style="color:#FB7701">MX$47.43</span></span><div id="bagLast" style="--delay:0s"><span style="background:#FB7701"><img alt="" aria-hidden="true"></span></div></div><div id="bagRef" role="button" tabindex="0"><span>tras aplicar promociones a</span><span>MX$91.05</span></div><div><div id="bagLimit" role="button" tabindex="0" style="background-color:#FEEFE1">Límite 1</div></div></div>
 <input id="bagQty" value="1"></div>
 <div><div id="bagGone"><span>Artículos no disponibles (1)</span><div id="bagSee" role="button" tabindex="0">Ver todo</div></div><div><div><div id="splide01" role="region"><div data-tooltip="Unavaliable-Goods-1"><div role="button" tabindex="0">Agotado</div></div></div></div></div></div>
 <div id="sc_rec_title" role="group" tabindex="0"><span>Artículos que tal vez quieras agregar</span></div><div id="bagRec"><div role="region"><div data-tooltip="goodContainer-1"><h3>Otro</h3><div data-type="price">MX$1</div></div></div></div></div>
 <div id="bagSum" style="position:sticky;top:0"><div><div>Descuento <span id="bagDisc" style="color:#FB7701">-MX$43.62</span></div><div id="bagTotal">Total MX$47.43</div><div id="bagBlack" style="background-color:#000000"><div><span>MX$43.62 DE DESCUENTO</span><span data-countdown="true">11:24:03</span></div></div>
 <div><div id="bagPay" role="button" tabindex="0" style="background-color:rgb(251, 119, 1)"><span></span><div><div id="bagMin"><span>Mín. de MX$160.00 para hacer el pedido</span></div><div id="bagUrgent"><span>-47.9% Últimos 2 días</span></div></div></div><div><div id="bagPal" role="button" tabindex="0"><span></span><div id="bagPalText">Finalizar compra rápida con <img alt="PayPal"></div></div></div></div>
 <div data-checkout-boundary="true"></div><div id="bagSafe">No se te cobrará hasta que revises este pedido.</div><div id="bagTerms"><span style="color:#757575">La disponibilidad y el precio de los artículos no están garantizados hasta que se finalice el pago.</span></div><div id="bagFee">Se cobrará un cargo de MX$20.</div></div></div></div></div>`;
 await navigate("/mx/shopping_cart.html",bagPage,"es");
 await p.evaluate(()=>{const h=document.querySelector("#mainHeader");window.oldHead=[...h.childNodes];h.innerHTML='<div><div><div id="bagStrip" role="region"><div role="button" tabindex="0">Envío gratis</div></div><div><div><a href="/" title="temu">Temu</a><span id="bagLock">Todos los datos están protegidos</span></div></div></div></div>';window.hits=[];for(const id of ["bagAll","bagRemove","bagPay","bagPal","bagSee"])document.getElementById(id).addEventListener("click",()=>hits.push(id));});
 await frame(p);await frame(p);
 const bagOut=["#bagStrip","#bagLock","#bagHome","#bagFree","#splide02","#bagStock","#bagTimer","#bagLast","#bagRef","#splide01","#sc_rec_title","#bagRec","#bagBlack","#bagUrgent","#bagSafe","#bagMin","#bagPalText"];
 const bagIn=["#mainHeader a","h1","#bagNote","#bagAll","#bagItem a","#bagRemove","#bagPrice","#bagLimit","#bagQty","#bagGone","#bagSee","#bagDisc","#bagTotal","#bagPay","#bagPal","#bagFee","#bagTerms","#bagTax"];
 // Contrast of a text against the first painted background behind it.
 const contrast=s=>p.evaluate(s=>{const n=document.querySelector(s),nums=v=>v.match(/[\d.]+/g).map(Number);const over=[];for(let e=n;e;e=e.parentElement){const c=nums(getComputedStyle(e).backgroundColor);if(c[3]===undefined||c[3]>0)over.push(c);if(c[3]===undefined)break}let bg=[255,255,255];for(const c of over.reverse()){const a=c[3]??1;bg=bg.map((v,i)=>v*(1-a)+c[i]*a)}const l=c=>{const [r,g,b]=c.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};const [a,b]=[l(nums(getComputedStyle(n).color)),l(bg)].sort((x,y)=>y-x);return (a+.05)/(b+.05)},s);
 const label=s=>p.evaluate(s=>getComputedStyle(document.querySelector(s),"::after").content.replaceAll('"',""),s);
 const labels=async(pay,pal)=>assert.deepEqual([await label("#bagPay"),await label("#bagPal")],[pay,pal]);
 for(const s of bagOut)assert.equal(await seen(s),false,"left in cart "+s);
 for(const s of bagIn)assert.ok(await seen(s),"cart page keeps "+s);
 for(const [s,k,v] of [["#bagNote","backgroundColor",clear],["#bagPrice","color",dark],["#bagDisc","color",dark],["#bagPay","backgroundColor",dark]])assert.equal(await css(s,k),v,s+" "+k);
 assert.ok(await contrast("#bagTax span")>4.5,"tax tag is readable");
 await labels("Comprar","Pagar con PayPal");
 for(const s of ["#bagAll","#bagRemove","#bagPay","#bagPal","#bagSee"])await p.locator(s).click();
 assert.deepEqual(await p.evaluate(()=>hits),["bagAll","bagRemove","bagPay","bagPal","bagSee"]);
 // Focus after the click must not bring the slogan back.
 await frame(p);assert.equal(await seen("#bagUrgent"),false);await labels("Comprar","Pagar con PayPal");
 // Temu also renders these blocks with a relative position and a countdown in the button.
 await p.evaluate(()=>{for(const n of document.querySelectorAll('#main_scale [style*="sticky"]'))n.style.position="relative";document.querySelector("#bagMin span").textContent="Último día de 72.5% de descuento";document.querySelector("#bagUrgent").innerHTML='<span>Pagar (1)</span><span data-countdown="true">11:57:02</span>'});
 await clean(false);await clean(true);
 for(const s of bagOut)assert.equal(await seen(s),false,"left in relative cart "+s);
 for(const s of bagIn)assert.ok(await seen(s),"relative cart keeps "+s);
 assert.equal(await css("#bagNote","backgroundColor"),clear);assert.equal(await css("#bagPay","backgroundColor"),dark);
 await labels("Comprar","Pagar con PayPal");
 for(const [lang,...x] of [["en","Buy","Pay with PayPal"],["fr","Acheter","Payer avec PayPal"],["de","Kaufen","Mit PayPal zahlen"],["it","Acquista","Paga con PayPal"],["pt","Comprar","Pagar com PayPal"]]){await p.evaluate(l=>{document.documentElement.lang=l},lang);await labels(...x);}
 await p.evaluate(()=>{document.documentElement.lang="es"});await frame(p);await frame(p);
 // The minimum returns to the button when no notice states it, and so does a blocked state.
 await p.evaluate(()=>{document.querySelector("#bagMin span").textContent="Mín. de MX$160.00 para hacer el pedido";document.querySelector("#bagNote").style.display="none"});
 await frame(p);await frame(p);assert.ok(await seen("#bagMin"),"minimum without notice");
 await p.evaluate(()=>{document.querySelector("#bagNote").style.display=""});
 await frame(p);await frame(p);assert.equal(await seen("#bagMin"),false);
 await p.evaluate(()=>{document.querySelector("#bagMin span").textContent="Agotado"});
 await frame(p);await frame(p);assert.ok(await seen("#bagMin"),"blocked state");
 await p.evaluate(()=>{document.querySelector("#bagMin span").textContent="Mín. de MX$160.00 para hacer el pedido"});
 await frame(p);
 // Low stock, a different filter count and an actual condition come back.
 await p.evaluate(()=>{document.querySelector("#bagStock span").textContent="3 disponible(s)";document.querySelector("#bagCount").textContent="(2)";document.querySelector("#bagSafe").textContent="Cargo de MX$15";document.querySelector("#bagFree").textContent="Envío gratis desde MX$299"});
 await frame(p);await frame(p);
 for(const s of ["#bagStock","#splide02","#bagSafe","#bagFree"])assert.ok(await seen(s),"condition kept "+s);
 assert.ok(await contrast("#bagStock span")>4.5,"low stock is readable");
 await clean(false);for(const s of bagOut)assert.ok(await seen(s)||s==="#bagLast","restored "+s);
 assert.equal(await count("[data-mtu-part]"),0);assert.equal(await css("#bagPay","backgroundColor"),"rgb(251, 119, 1)");
 await clean(true);
 for(const path of ["/mx/checkout.html","/mx/payment.html","/mx/address.html","/mx/login.html","/mx/order.html","/mx/cart_payment.html"]){await navigate(path,bagPage,"es");assert.equal(await count("[data-mtu-clean]"),0,"excluded "+path);}
 await p.evaluate(()=>{document.querySelector("#mainHeader").replaceChildren(...oldHead)});
 console.log("PASS cart page essentials, conditions, native actions, restore and excluded payment paths");
 // Synthetic. No real Temu popup has been captured yet.
 const popups=await start({mtuEnabled:true},"/us/test-g-9.html",shell(product(cases[1])));
 const show=(id,html)=>popups.evaluate(([id,html])=>{
   let host=document.querySelector("#portal");
   if(!host){host=document.createElement("div");host.id="portal";document.body.append(host);}
   host.insertAdjacentHTML("beforeend",'<div role="dialog" aria-modal="true" id="'+id+'">'+html+'</div>');
   const dialog=host.lastElementChild;dialog.querySelector("[aria-label=Close]").onclick=()=>dialog.remove();
 },[id,html]);
 const x='<button aria-label="Close">x</button>';
 // The driver marks every call as a gesture, so state it explicitly here.
 const gesture=on=>popups.evaluate(on=>Object.defineProperty(navigator,"userActivation",{configurable:true,value:{isActive:on}}),on);
 await gesture(false);
 await show("wheel","<h2>Spin to win a free gift</h2>"+x);
 await popups.waitForSelector("#wheel",{state:"detached"});
 for(const [id,html] of [["variant","<h2>Choose size</h2>"+x],["login",'<h2>Coupon</h2><input type="password">'+x],["pay","<h2>Coupon for your payment</h2>"+x]]){
   await show(id,html);await frame(popups);
   assert.equal(await popups.locator("#"+id).count(),1,id);
   await popups.evaluate(id=>document.getElementById(id).remove(),id);await frame(popups);
 }
 // A dialog the person asked for is never closed.
 await gesture(true);
 await show("mine","<h2>Coupon details</h2>"+x);await frame(popups);
 assert.equal(await popups.locator("#mine").count(),1);
 // Reading it for a while must not close it, even if the page changes meanwhile.
 await gesture(false);await popups.evaluate(()=>document.querySelector("[role=main]").append(document.createElement("div")));await frame(popups);await frame(popups);
 assert.equal(await popups.locator("#mine").count(),1,"requested dialog stays open");
 assert.equal(await popups.locator("[data-mtu-clean]").count(),1);
 await popups.close();
 console.log("PASS promotional dialog closed, useful and requested dialogs kept");
 for(const path of ["cart","checkout","login","address","orders","pay"]){
   await navigate("/mx/"+path+".html",product(cases[0]),"es");
   assert.equal(await count("[data-mtu-clean],[data-mtu-part],[data-mtu-icon]"),0);
 }
 assert.deepEqual(errors,[]);
 console.log("PASS sensitive paths",browser.version());
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
