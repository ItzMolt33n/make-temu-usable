// Loads the real extension on synthetic pages served under the shop's address.
// The driver answers these URLs locally. Nothing reaches Temu.
const assert = require("node:assert/strict");
const {cases,product} = require("./fixture.cjs");
const origin = "https://www.temu.com";
const shell = (lang,main,script="") => `<!doctype html><html lang="${lang}"><body><div id="main_scale">
<header id="mainHeader"><div role="region"><div id="strip" style="background:orange">Promo</div></div>
<div role="navigation"><div id="searchBar"><input id="searchInput"></div></div></header>
<main role="main">${main}</main></div><script>${script}</script></body></html>`;
// Record what is on screen after each frame. The product arrives 300 ms late.
const late = html => `
  window.seen={covered:0,original:0,clean:0};
  const channel=new MessageChannel();
  channel.port1.onmessage=()=>{
    if(getComputedStyle(document.documentElement,"::after").position==="fixed") seen.covered++;
    else if(document.querySelector("[data-mtu-clean]")) seen.clean++;
    else seen.original++;
    requestAnimationFrame(()=>channel.port2.postMessage(0));
  };
  requestAnimationFrame(()=>channel.port2.postMessage(0));
  setTimeout(()=>{document.querySelector("main").innerHTML=${JSON.stringify(html).replaceAll("<","\\u003c")}},300);`;
const urls = {
  es:origin+"/mx/bed-g-1.html", en:origin+"/us/bed-g-2.html", late:origin+"/mx/late-g-3.html",
  unknown:origin+"/mx/unknown-g-4.html", checkout:origin+"/mx/checkout.html"
};
module.exports = async ({open,popup,shows,store,cleaned}) => {
  const press = async on => { await popup.getByRole("button").click(); await shows(popup,on); };
  const covered = p => p.locator("html[data-mtu-pending]").count();
  await store(popup,{mtuEnabled:true});
  await shows(popup,true);
  const tabs = [await open(urls.es),await open(urls.en)];
  for (const p of tabs) {
    await cleaned(p,true);
    await p.selectOption("#color","B");
    await p.fill("#selectCount","2");
    await p.evaluate(()=>{
      window.loaded="same document";
      window.nativeBuy=document.querySelector("#buy");
      window.before=[...document.querySelectorAll("#goods_price > :not([data-mtu-details])")].map(n=>n.textContent).join("|");
    });
    assert.equal(await p.locator("#strip").isVisible(),false);
  }
  for (const on of [false,true,false,true]) {
    await press(on);
    for (const p of tabs) {
      await cleaned(p,on);
      assert.equal(await p.locator("#strip").isVisible(),!on);
      assert.ok(await p.locator("#searchInput").isVisible() && await p.locator("#buy").isVisible());
      assert.ok(await p.evaluate(()=>loaded==="same document" && nativeBuy===document.querySelector("#buy") &&
        document.querySelector("#color").value==="B" && document.querySelector("#selectCount").value==="2" &&
        [...document.querySelectorAll("#goods_price > :not([data-mtu-details])")].map(n=>n.textContent).join("|")===before));
      if (!on) assert.equal(await p.evaluate(()=>[...document.querySelectorAll("*")].filter(n=>
        n.getAttributeNames().some(k=>k.startsWith("data-mtu"))).length),0,"nothing of ours is left");
    }
  }
  for (const p of tabs) await p.close();
  const slow = await open(urls.late);
  await cleaned(slow,true);
  await slow.waitForFunction(()=>seen.clean>2);
  const seen = await slow.evaluate(()=>window.seen);
  console.log("First paint",seen);
  assert.ok(seen.covered>0 && seen.original===0,"original presentation painted "+JSON.stringify(seen));
  assert.equal(await covered(slow),0);
  await slow.close();
  const unknown = await open(urls.unknown);
  await unknown.waitForSelector("html:not([data-mtu-pending])",{state:"attached"});
  assert.equal(await unknown.locator("[data-mtu-clean],[data-mtu-part]").count(),0);
  assert.ok(await unknown.locator("#strip").isVisible());
  await unknown.close();
  const checkout = await open(urls.checkout);
  assert.equal(await covered(checkout),0);
  assert.equal(await checkout.locator("[data-mtu-clean],[data-mtu-part]").count(),0);
  await checkout.close();
  await press(false);
};
module.exports.pages = {
  [urls.es]:shell("es",product(cases[0])), [urls.en]:shell("en",product(cases[1])),
  [urls.late]:shell("es","",late(product(cases[0]))),
  [urls.unknown]:shell("es","<h1>Unknown</h1>"), [urls.checkout]:shell("es",product(cases[0]))
};
