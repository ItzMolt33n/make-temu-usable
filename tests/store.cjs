const assert = require("node:assert/strict");
module.exports = async ({shop:p,url,steps}) => {
  const slot = name=>'[data-slot="'+name+'"]';
  const text = selector=>p.locator(selector).innerText();
  const shown = async (selector,expected=true)=>assert.equal(await p.locator(selector).isVisible(),expected,selector);
  const tick = () => p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))));
  const clean = async on=>{
    if ((await p.locator("[data-mtu-clean]").count()>0)!==on) await p.click("#clean");
    await tick();
    assert.equal(await p.locator("[data-mtu-clean]").count(),on?1:0);
    assert.equal(await text("#clean"),on?"Restaurar Temu":"Limpiar Temu");
  };
  const route = async hash => {
    await p.evaluate(hash=>{location.hash=hash;},hash);
    await tick();
  };
  await p.addInitScript(()=>{
    const live = new Set();
    let mutations=0;
    for (const key of ["MutationObserver","ResizeObserver"]) {
      const Observer=window[key];
      window[key]=class extends Observer {
        constructor(fn) {
          // Playwright injects its own listener. Count only observers created by the engine.
          const owned = new Error().stack.includes("/content/engine.js");
          super((...args)=>{ if (owned) mutations++; fn(...args); });
          this.owned = owned;
        }
        observe(...args) { super.observe(...args); if (this.owned) live.add(this); }
        disconnect() { live.delete(this); super.disconnect(); }
      };
    }
    window.observations = ()=>({live:live.size,mutations});
  });
  await p.reload();
  await tick();
  await steps("T01","Native price, reviews, duplicate offer and mixed action",async()=>{
    await shown("[data-mtu-clean]");
    assert.equal(await p.evaluate(()=>observations().live),3);
    await shown(slot("app"),false);
    await clean(false);
    await shown(slot("discount")); await shown(slot("app"));
    await clean(true);
    await shown(slot("discount"),false);
    assert.match(await text(slot("rating")),/4.4.*620/);
    assert.match(await text("#buy"),/87 % OFF · Agregar al carrito/);
    assert.equal(await text("#price"),"MX$185.11");
    for (const selector of ["#price",slot("rating")]) await shown(selector);
    assert.ok(await p.locator("#price").evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=32));
    await p.locator("#thumbs button").nth(1).click();
    await shown("#zoom .pic1");
    await p.click("#zoom"); await shown("#large[open]");
    await p.keyboard.press("Escape"); await tick();
  });
  await steps("T02","Both minimum order conditions",async()=>{
    for (const on of [false,true]) {
      await clean(on);
      await shown(slot("minimum"));
      assert.match(await text(slot("minimum")),/MX\$160 en tu primer pedido · MX\$240 después/);
    }
  });
  await steps("T03","Free shipping, interval and conditional late credit",async()=>{
    await shown(slot("delivery"));
    assert.match(await text(slot("delivery")),/Envío gratis.*3 al 19 de enero.*MX\$35 si la entrega se retrasa/s);
    assert.equal(await text("#price"),"MX$185.11");
  });
  await steps("T04","Qualifiers, unit, composition and expiry",async()=>{
    await route("#cover");
    await shown('[data-mtu-clean]');
    assert.match(await text(slot("summary")),/Desde.*MX\$89.90.*con cupón · por unidad.*100 % algodón/s);
    assert.equal(await p.locator(slot("clock")).evaluate(el=>getComputedStyle(el).animationName),"none");
    assert.match(await text(slot("clock")),/3 de enero/);
    await clean(false);
    await p.emulateMedia({reducedMotion:"no-preference"});
    assert.equal(await p.locator(slot("clock")).evaluate(el=>getComputedStyle(el).animationName),"pulse");
    await p.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await p.locator(slot("clock")).evaluate(el=>getComputedStyle(el).animationName),"none");
    await clean(true);
    await route("#bed");
  });
  await steps("T05","Disclosure association through filtering and sorting",async()=>{
    await p.selectOption("#sort",{index:1});
    await p.check("#filter");
    await shown("#reviews article:visible span[lang=en]");
    assert.match(await text("#reviews article:visible"),/Incentivized Review/);
    await shown("aside");
    assert.match(await text("aside"),/Cama acolchada.*Patrocinado/s);
  });
  await steps("T06","Single price mutation, native stock and unavailable size",async()=>{
    await p.evaluate(()=>{
      window.changes=0;
      window.counter=new MutationObserver(list=>changes+=list.length);
      counter.observe(document.querySelector("#price"),{subtree:true,childList:true,characterData:true});
    });
    await p.locator("#sizes label").nth(1).click(); await tick();
    assert.equal(await p.evaluate(()=>{counter.disconnect();return changes;}),1);
    assert.equal(await text("#price"),"MX$219.50");
    assert.match(await text("#availability"),/Quedan 2/);
    assert.ok(await p.isDisabled("[value=L]"));
    await p.click("#more"); await p.click("#stock"); await tick();
    assert.ok(await p.isDisabled("#buy"));
    assert.match(await text("#availability"),/Agotado/);
    await shown(slot("discount"));
    await p.click("#stock"); await tick();
    assert.ok(await p.isEnabled("#buy"));
    await shown(slot("discount"),false);
    await p.click("#more");
  });
  await steps("T07","Keyboard dialog, focus return, visible focus, scroll",async()=>{
    await p.focus("#colors"); await p.keyboard.press("Enter"); await tick();
    await shown("#picker[open]");
    await shown("[data-mtu-clean]",false);
    await p.keyboard.press("Tab"); await p.keyboard.press("Enter"); await tick();
    assert.match(await text("#colors"),/Arena/);
    assert.equal(await p.evaluate(()=>document.activeElement.id),"colors");
    assert.ok(await p.locator("#colors").evaluate(n=>n.matches(":focus-visible") && parseFloat(getComputedStyle(n).outlineWidth)>=2));
    await p.keyboard.press("Enter");await p.keyboard.press("Escape");await tick();
    await shown("#picker",false);
    await p.evaluate(()=>scrollTo(0,190));await tick();
    assert.ok(await p.evaluate(()=>scrollY>0));
  });
  await steps("T08","Single, equivalent, offscreen and disabled cart links",async()=>{
    await p.evaluate(()=>scrollTo(0,0));await tick();
    const float=slot("floating");
    await shown(float,false); await shown("[data-cart]");
    await p.locator(float).evaluate(el=>el.title="Consulta las condiciones de envío");
    await tick();await shown(float);
    await p.locator(float).evaluate(el=>el.removeAttribute("title"));
    await tick();await shown(float,false);
    await p.evaluate(()=>scrollTo(0,320));await tick();await shown(float);
    await p.evaluate(()=>{scrollTo(0,0);document.querySelector("[data-cart]").setAttribute("aria-disabled","true");});
    await tick();await shown(float);
    await p.locator("[data-cart]").evaluate(el=>el.remove());await tick();await shown(float);
    await p.click(float); await tick();
    assert.match(await text("h1"),/Carrito/);
    await route("#bed");
  });
  await steps("T09","Ten rapid switches, no residual work, node identity & selection",async()=>{
    await p.locator("#sizes label").nth(1).click();
    await clean(false);
    await p.evaluate(()=>{
      window.baseline=document.querySelector("#shop").innerHTML;
      window.nativeButton=document.querySelector("#buy");
      for (let i=0;i<10;i++) document.querySelector("#clean").click();
    });
    await tick();
    assert.ok(await p.evaluate(()=>document.querySelector("#buy")===nativeButton &&
      document.querySelector("#shop").innerHTML===baseline && document.querySelector("[value=M]").checked));
    assert.equal(await p.locator("[data-mtu-clean],[data-mtu-part]").count(),0);
    assert.equal(await p.evaluate(()=>observations().live),0);
    await clean(true);await clean(false);
    assert.equal(await p.evaluate(()=>observations().live),0);
    await clean(true);
  });
  await steps("T10","Product replacement, results, payment, history, mismatched routes",async()=>{
    await clean(true);await route("#cover"); await shown('[data-mtu-clean]');
    await route("#results"); await shown("[data-mtu-clean]",false);
    await route("#checkout"); await shown("[data-mtu-clean]",false);
    await p.goBack(); await tick(); await shown("[data-mtu-clean]",false);
    await p.goBack(); await tick(); await shown('[data-mtu-clean]');
    await p.goForward(); await tick(); await shown("[data-mtu-clean]",false);
    await route("#bed");
    await p.evaluate(()=>history.pushState({}, "", "#checkout")); await tick();
    await shown("[data-mtu-clean]",false);
    await p.evaluate(()=>history.replaceState({}, "", "#bed")); await tick();
    await shown('[data-mtu-clean]');
    await p.evaluate(()=>{
      const root=document.querySelector("[data-sku]");
      window.old=root; root.replaceWith(root.cloneNode(true));
      for (const node of document.querySelectorAll("[data-mtu-clean],[data-mtu-part]")) {
        node.removeAttribute("data-mtu-clean");node.removeAttribute("data-mtu-part");
      }
    }); await tick();
    assert.ok(await p.evaluate(()=>!old.hasAttribute("data-mtu-clean")&&!old.querySelector("[data-mtu-part]")));
    await shown('[data-mtu-clean]');
  });
  await steps("T11","Reused text, late condition, nested control and disclosure",async()=>{
    const badge=p.locator(slot("popular"));
    await shown(slot("popular"),false);
    await badge.evaluate(el=>{el.firstChild.data="No disponible para envío a islas";}); await tick();
    await shown(slot("popular"));
    await badge.evaluate(el=>{el.textContent="65K+ ventas";});await tick();await shown(slot("popular"),false);
    await badge.evaluate(el=>el.append(document.createElement("button")));await tick();await shown(slot("popular"));
    await p.locator(".related").evaluate(el=>el.append("Aviso del producto principal")); await tick();await shown(".related");
    await p.locator(slot("app")).evaluate(el=>el.append(" · pedido mínimo"));await tick();await shown(slot("app"));
  });
  await steps("T14","Unknown page, malformed subtree, isolated faults and failed popup saves",async()=>{
    await route("#unknown");await shown("[data-mtu-clean]",false);
    await shown("main a");
    await route("#bed");
    await p.evaluate(()=>{window.saved=mtu.classify; mtu.classify=(node,role,...args)=>{
      if (role==="popular") throw Error("fixture");
      return saved(node,role,...args);
    };document.querySelector("[data-slot=popular]").classList.add("reused");});await tick();
    await shown(slot("popular"));await shown(slot("app"),false);
    await p.evaluate(()=>{mtu.classify=saved;document.querySelector("h1").remove();});await tick();
    assert.equal(await p.locator("[data-mtu-clean],[data-mtu-part]").count(),0);
    assert.ok(await p.isEnabled("#buy"));
    await route("#cover");await route("#bed");
    await p.evaluate(()=>{window.valid=mtuDemoAdapter.detect;mtuDemoAdapter.detect=()=>{throw Error("fixture");};
      document.querySelector("#buy").className="test";}); await tick();
    await shown("[data-mtu-clean]",false);
    await p.evaluate(()=>{mtuDemoAdapter.detect=valid;document.querySelector("#buy").className="";});await tick();
    await shown('[data-mtu-clean]');
  });
  await steps("T15","Delayed recommendations and stable mutation counter",async()=>{
    await p.click("#more");
    for (const on of [true,false]) {
      await clean(on);
      await p.click("#late");
      await p.waitForFunction(()=>document.getElementById("notice").textContent==="Carga finalizada");
      await tick();
      assert.equal(await p.locator(".related").count(),1);
      await shown(".related",!on);
      const before=await p.evaluate(()=>observations());
      await p.waitForTimeout(250);
      assert.deepEqual(await p.evaluate(()=>observations()),before);
    }
  });
};
