// Creates an isolated unpacked build for exercising storage across demo tabs.
const fs = require("node:fs");
const path = require("node:path");
const source = require("../extension/manifest.json");

function build(dir = ".test-demo") {
  fs.mkdirSync(dir, {recursive:true});
  for (const name of ["demo","extension","_locales"]) {
    fs.cpSync(name === "_locales" ? "extension/_locales" : name, path.join(dir,name),{recursive:true});
  }
  const manifest = {
    ...source, name:source.name+" (Local demo)", options_page:"demo/index.html",
    icons:Object.fromEntries(Object.entries(source.icons).map(([n,file])=>[n,"extension/"+file])),
    action:{default_popup:"extension/popup/index.html",default_title:source.short_name}
  };
  delete manifest.content_scripts;
  manifest.action.default_icon = manifest.icons;
  fs.writeFileSync(path.join(dir,"manifest.json"),JSON.stringify(manifest,null,2));
  return path.resolve(dir);
}
if (require.main === module) console.log(build());
module.exports = build;
