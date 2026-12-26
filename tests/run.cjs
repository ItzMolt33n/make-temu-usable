const {chromium} = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");
const build = require("./dev.cjs");
const pack = require("./package.cjs");
const runCases = require("./store.cjs");
const runLayouts = require("./layout.cjs");
const runSite = require("./site.cjs");

const screenshots = "docs/screens";
const url = pathToFileURL(path.resolve("demo/index.html")).href;
const results = {}, errors = [], traffic = [];
const temporary = fs.mkdtempSync(path.resolve(".test-run-"));
let context;
let browserVersion;
const steps = async (id, label, action) => {
  try {
    await action();
    results[id] = label;
    console.log("PASS", id, label);
  } catch(error) {
    console.error("FAIL",id,error);
    process.exitCode = 1;
  }
};
async function launch(locale="es-MX", profile="mx") {
  if (context) await context.close();
  context = await chromium.launchPersistentContext(path.join(temporary,profile),{
    channel:process.env.MTU_CHANNEL || "chrome", headless:true,
    viewport:{width:1280,height:900}, ignoreDefaultArgs:["--disable-extensions"],
    args:["--enable-unsafe-extension-debugging","--lang="+locale,"--disable-background-networking"]
  });
  browserVersion = context.browser().version();
  console.log(browserVersion,locale);
  context.setDefaultTimeout(3500);
  context.on("page",page => page.on("pageerror",error=>errors.push(error.message)));
  // Local fixtures answer under the shop's address. Everything else is refused.
  await context.route(/^https?:/,route=>{
    const body = runSite.pages[route.request().url()];
    if (body) return route.fulfill({contentType:"text/html; charset=utf-8",body});
    traffic.push(route.request().resourceType());
    return route.abort();
  });
  return context.browser().newBrowserCDPSession();
}
async function load(cdp,path) {
  const {extensions} = await cdp.send("Extensions.getExtensions");
  const same = extensions.find(x=>x.path === path && x.enabled);
  const {id} = same || await cdp.send("Extensions.loadUnpacked",{path});
  return "chrome-extension://"+id+"/";
}
async function open(address) {
  const p = await context.newPage();
  await p.goto(address);
  if (address.includes("/popup/")) {
    await p.waitForSelector("button:enabled");
    await p.getByRole("heading",{name:"Make Temu Usable",exact:true}).waitFor();
    assert.ok(await p.locator("img").evaluate(img=>img.complete && img.naturalWidth === 384));
  }
  if (address.includes("/demo/")) {
    assert.ok(await p.locator("#lab img").evaluate(img=>img.complete && img.naturalWidth === 384));
  }
  return p;
}
const words = {es:["Limpiar Temu","Restaurar Temu","Limpieza desactivada","Limpieza activada"],
  en:["Clean Temu","Restore Temu","Cleaning is off","Cleaning is on"]};
const folders = {fr:"fr",de:"de",it:"it","pt-BR":"pt_BR","pt-PT":"pt_PT"};
const texts = {};
for (const [lang,dir] of Object.entries(folders)) {
  const m = texts[lang] = JSON.parse(fs.readFileSync("extension/_locales/"+dir+"/messages.json","utf8"));
  words[lang] = ["clean","restore","off","on"].map(key=>m[key].message);
}
const data = p => p.evaluate(()=>chrome.storage.local.get(null));
const store = (p,value) => p.evaluate(async value=>{
  await chrome.storage.local.clear();
  await chrome.storage.local.set(value);
},value);
// Visible label, announced state and the accessible description agree.
async function shows(p,on,lang="es") {
  const button = p.getByRole("button",{name:words[lang][Number(on)],exact:true});
  await button.waitFor();
  assert.equal(await p.getByRole("status").textContent(),words[lang][2+Number(on)]);
  assert.equal(await button.getAttribute("aria-describedby"),await p.getByRole("status").getAttribute("id"));
}
const cleaned = (page,on) => page.waitForFunction(on=>!!document.querySelector("[data-mtu-clean]")===on,on);
const shot = async (p,name)=>p.locator("body").screenshot({path:screenshots+"/"+name+".png"});
async function failedSave(p,error,on,lang) {
  const before = await data(p);
  await p.evaluate(()=>{
    window.realSet = chrome.storage.local.set;
    chrome.storage.local.set = async () => { throw new Error("test"); };
  });
  await p.getByRole("button").click();
  await p.waitForSelector("[role=alert]:not(:empty)");
  assert.equal(await p.locator("[role=alert]").textContent(),error);
  await shows(p,on,lang);
  assert.deepEqual(await data(p),before);
  await p.evaluate(()=>{ chrome.storage.local.set = window.realSet; });
  await p.getByRole("button").click();
  await shows(p,!on,lang);
  assert.equal(await p.locator("[role=alert]").textContent(),"");
}
async function main() {
  fs.mkdirSync(screenshots,{recursive:true});
  fs.mkdirSync("test-results",{recursive:true});
  await pack();
  const folder = path.resolve("extension");
  const dev = build();
  let cdp = await launch();
  const base = await load(cdp,folder);
  let popup = await open(base+"popup/index.html");
  await steps("Panel","One button, keyboard, announced state, rapid clicks, failed save, restart",async()=>{
    assert.equal(await popup.evaluate(()=>chrome.runtime.getManifest().version),require("../package.json").version);
    await shows(popup,true);
    assert.deepEqual(await data(popup),{});
    assert.equal(await popup.locator("button,input,select,a,label,summary").count(),1);
    assert.equal(await popup.evaluate(()=>document.body.innerText.replace(/\s+/g," ").trim()),
      "Make Temu Usable Restaurar Temu Limpieza activada");
    assert.ok(await popup.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      document.querySelector("button").getBoundingClientRect().height>=44));
    await shot(popup,"popup-es");
    await popup.keyboard.press("Tab");
    assert.ok(await popup.locator("button:focus-visible").evaluate(n=>parseFloat(getComputedStyle(n).outlineWidth)>=2));
    await popup.keyboard.press("Enter");
    await shows(popup,false);
    assert.deepEqual(await data(popup),{mtuEnabled:false});
    await shot(popup,"popup-es-off");
    assert.ok(await popup.locator("button").evaluate(n=>n===document.activeElement));
    await popup.keyboard.press("Space");
    await shows(popup,true);
    // A burst during one write is one change. Separate quick clicks all count.
    await popup.evaluate(()=>{ for (let i=0;i<5;i++) document.querySelector("button").click(); });
    await popup.waitForTimeout(150);
    await shows(popup,false);
    assert.deepEqual(await data(popup),{mtuEnabled:false});
    await popup.evaluate(async()=>{
      for (let i=0;i<20;i++) {
        document.querySelector("button").click();
        await new Promise(resolve=>setTimeout(resolve,40));
      }
    });
    await popup.waitForTimeout(150);
    await shows(popup,false);
    assert.deepEqual(await data(popup),{mtuEnabled:false});
    await failedSave(popup,"No se pudo guardar el cambio. Vuelve a intentarlo.",false,"es");
    await popup.getByRole("button").click();
    await shows(popup,false);
    await popup.close();
    cdp = await launch();
    assert.equal(await load(cdp,folder),base);
    popup = await open(base+"popup/index.html");
    await shows(popup,false);
    assert.deepEqual(await data(popup),{mtuEnabled:false});
  });
  await steps("Migration","Original, Light, Focus, invalid values and new install",async()=>{
    for (const [saved,on] of [
      [{},true],[{mtuPreferences:{mode:"original",similar:true}},false],
      [{mtuPreferences:{mode:"light",similar:false}},true],[{mtuPreferences:{mode:"focus",similar:true}},true],
      [{mtuPreferences:{mode:"garbage",similar:1}},true],[{mtuEnabled:"no"},true],
      [{mtuEnabled:false,mtuPreferences:{mode:"focus"}},false]
    ]) {
      await store(popup,saved);
      await popup.reload();
      await shows(popup,on);
      assert.deepEqual(await data(popup),saved,"reading does not write");
      await popup.getByRole("button").click();
      await shows(popup,!on);
      assert.deepEqual(await data(popup),{mtuEnabled:!on},"one key after the first change");
    }
  });
  await steps("Site","Packaged scripts on local pages under the shop address",async()=>{
    await runSite({open,popup,shows,store,cleaned});
  });
  const devBase = await load(cdp,dev);
  const en = await open(devBase+"demo/index.html?lang=en");
  const es = await open(devBase+"demo/index.html");
  const panel = await open(devBase+"extension/popup/index.html");
  await steps("T12","Two demo tabs + popup",async()=>{
    await cleaned(es,true);
    await cleaned(en,true);
    await es.locator("#sizes label").nth(1).click();
    await es.evaluate(()=>scrollTo(0,185));
    await panel.getByRole("button").click();
    for (const page of [es,en]) await cleaned(page,false);
    assert.ok(await es.evaluate(()=>scrollY>0));
    assert.ok(await es.isChecked("[value=M]"));
    await es.waitForSelector(".related",{state:"visible"});
    await panel.close();
    const again = await open(devBase+"extension/popup/index.html");
    await shows(again,false);
    await again.getByRole("button").click();
    for (const page of [es,en]) {
      await cleaned(page,true);
      assert.equal(await page.locator(".related").isVisible(),false);
    }
    assert.ok(await es.isChecked("[value=M]"));
    await again.close();
  });
  const englishProduct = await en.locator("h1").textContent();
  await en.close(); await es.close();
  const shop = await open(url);
  await runCases({shop, url, steps});
  await shop.close();
  await steps("Layout","Three widths at 100% and 200% Chrome zoom, plus reduced motion",async()=>{
    await runLayouts({open,url,popup,screenshots});
  });
  cdp = await launch("en-US","en");
  popup = await open(await load(cdp,folder)+"popup/index.html");
  await steps("T13","ES panel/EN product and EN panel/ES product",async()=>{
    await shows(popup,true,"en");
    await shot(popup,"popup-en");
    await failedSave(popup,"Could not save the change. Try again.",true,"en");
    assert.match(englishProduct,/Plush cave bed/);
    const enDev = await load(cdp,dev);
    const demo = await open(enDev+"demo/index.html");
    const chooser = await open(enDev+"extension/popup/index.html");
    await cleaned(demo,true);
    await shows(chooser,true,"en");
    assert.match(await demo.locator("h1").textContent(),/Cama tipo cueva/);
    assert.match(await demo.locator("[data-slot=minimum]").innerText(),/primer pedido/);
  });
  await steps("Languages","French, German, Italian and both Portuguese panels, description, failed save and size",async()=>{
    for (const [locale,lang] of [["fr-FR","fr"],["de-DE","de"],["it-IT","it"],["pt-BR","pt-BR"],["pt-PT","pt-PT"]]) {
      const session = await launch(locale,"lang-"+lang);
      const p = await open(await load(session,folder)+"popup/index.html");
      await shows(p,true,lang);
      const manifest = await p.evaluate(()=>chrome.runtime.getManifest());
      assert.equal(manifest.description,texts[lang].description.message);
      assert.equal(manifest.name,"Make Temu Usable — UI Cleaner");
      assert.equal((await p.evaluate(()=>document.documentElement.lang)).split("-")[0],lang.split("-")[0]);
      const height = () => p.locator("button").evaluate(n=>n.getBoundingClientRect().height);
      assert.equal(await height(),44,lang+" label fits on one line");
      await shot(p,"popup-"+lang);
      await failedSave(p,texts[lang].error.message,true,lang);
      assert.equal(await height(),44,lang+" label fits on one line");
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
  });
  cdp = await launch("pl-PL","pl");
  popup = await open(await load(cdp,folder)+"popup/index.html");
  await steps("T16","ZIP, clean permissions, English fallback, no page external requests or unexpected storage",async()=>{
    await shows(popup,true,"en");
    assert.deepEqual(traffic,[]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(await data(popup),{});
  });
  if (!process.exitCode) {
    assert.equal(Object.keys(results).length,21);
    fs.writeFileSync("docs/results.json",JSON.stringify({chrome:browserVersion,tests:results,externalRequests:traffic.length,pageErrors:errors.length},null,2)+"\n");
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  if (context) await context.close();
  if (path.dirname(temporary)===process.cwd() && path.basename(temporary).startsWith(".test-run-")) {
    fs.rmSync(temporary,{recursive:true,force:true,maxRetries:3,retryDelay:200});
  }
});
