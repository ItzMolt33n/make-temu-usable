const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");
const sharp = require("sharp");
const logo = require("./logo.cjs");
const {version,name} = require("../package.json");
const file = name+"-"+version+".zip";
const allow = [
  "manifest.json","preferences.js","content/engine.js","content/catalog.js","content/rules.js","content/styles.css","content/temu.js",
  "popup/index.html","popup/popup.js","popup/popup.css","_locales/en/messages.json","_locales/es/messages.json",
  "_locales/fr/messages.json","_locales/de/messages.json","_locales/it/messages.json","_locales/pt_BR/messages.json","_locales/pt_PT/messages.json",
  "icons/16.png","icons/32.png","icons/48.png","icons/128.png","icons/logo.png"
].sort();
module.exports = async function pack() {
  const zip = new JSZip();
  const files = fs.readdirSync("extension",{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
    .map(e=>path.relative("extension",path.join(e.parentPath,e.name)).split(path.sep).join("/"));
  assert.deepEqual(files.sort(),allow);
  for (const f of allow) zip.file(f,fs.readFileSync("extension/"+f),{createFolders:false,date:new Date("2026-01-01T00:00:00Z")});
  fs.writeFileSync(file,await zip.generateAsync({type:"nodebuffer",compression:"DEFLATE"}));
  const read = await JSZip.loadAsync(fs.readFileSync(file),{checkCRC32:true});
  assert.deepEqual(Object.keys(read.files).sort(),allow);
  const content = f => read.file(f).async("string");
  const manifest = JSON.parse(await content("manifest.json"));
  assert.equal(manifest.version,version);
  assert.equal(manifest.name,"Make Temu Usable — UI Cleaner");
  assert.equal(manifest.short_name,"Make Temu Usable");
  assert.equal(manifest.manifest_version,3);
  assert.deepEqual(manifest.permissions,["storage"]);
  assert.deepEqual(Object.keys(manifest).sort(),["action","content_scripts","default_locale","description","icons","manifest_version","name","permissions","short_name","version"]);
  assert.equal(manifest.content_scripts.length,1);
  const [script] = manifest.content_scripts;
  assert.deepEqual(script.matches,["https://www.temu.com/*"]);
  assert.equal(script.run_at,"document_start");
  assert.equal(script.all_frames,false);
  // A working popup alone used to pass packaging with a disabled live adapter.
  assert.deepEqual(script.js,["preferences.js","content/rules.js","content/engine.js","content/catalog.js","content/temu.js"]);
  assert.deepEqual(script.css,["content/styles.css"]);
  const entry = await content("content/temu.js");
  assert.match(entry,/const verifiedAdapter\s*=\s*\{/);
  assert.match(entry,/mtu\.start\(verifiedAdapter\)/);
  assert.match(entry,/mtu\.watch\(apply,/);
  assert.match(await content("content/styles.css"),/data-mtu-part="mx-price"/);
  assert.equal(manifest.default_locale,"en");
  for (const ref of [...script.js,...script.css,manifest.action.default_popup,...Object.values(manifest.icons),
    ...Object.values(manifest.action.default_icon)]) assert.ok(read.file(ref),ref);
  assert.deepEqual(manifest.action.default_icon,manifest.icons);
  assert.deepEqual(Object.keys(manifest.icons),["16","32","48","128"]);
  for (const [size,ref] of Object.entries({...manifest.icons,384:"icons/logo.png"})) {
    const image = sharp(await read.file(ref).async("nodebuffer"));
    const meta = await image.metadata();
    assert.deepEqual([meta.format,meta.width,meta.height],["png",Number(size),Number(size)]);
    const expected = await logo(Number(size)).removeAlpha().raw().toBuffer();
    const actual = await image.removeAlpha().raw().toBuffer();
    const difference = actual.reduce((total,c,i)=>total+Math.abs(c-expected[i]),0)/actual.length;
    assert.ok(difference<2,ref+" does not match the author's logo");
  }
  const popup = await content(manifest.action.default_popup);
  assert.equal(popup.match(/<button/g).length,1);
  assert.doesNotMatch(popup,/<(?:input|select|fieldset|label|a)\b/);
  for (const f of script.js.concat(script.css,"popup/popup.js")) {
    assert.doesNotMatch(await content(f),/mtu-mode|prefs|"light"|"focus"(?!,)|Suave|Enfoque/,f);
  }
  for (const [,ref] of popup.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(read.file(path.posix.join("popup",ref)),ref);
  for (const lang of ["en","es","fr","de","it","pt_BR","pt_PT"]) {
    const messages = JSON.parse(await content("_locales/"+lang+"/messages.json"));
    // The panel's strings and nothing left from the mode selector.
    assert.deepEqual(Object.keys(messages).sort(),["clean","description","error","off","on","readError","restore"]);
    for (const {message} of Object.values(messages)) assert.ok(message && message.length<=132,message);
  }
  for (const f of allow) {
    assert.deepEqual(await read.file(f).async("nodebuffer"),fs.readFileSync("extension/"+f));
    if (/\.(js|css|html)$/.test(f)) assert.doesNotMatch((await content(f)).replace('const ns = "http://www.w3.org/2000/svg";',""),
      /https?:|<iframe|fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|data-slot|data-sku|mtuDemo|innerHTML|@import|url\(/i,f);
  }
  console.log(file,allow.length,"files verified",fs.statSync(file).size,"bytes");
  return file;
};
if (require.main === module) module.exports();
