const sharp = require("sharp");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const logo = require("./logo.cjs");
const sizes = [16,32,48,128];
const layers = [];
const light = "white", dark = "#202124";
(async () => {
  let x = 20;
  fs.mkdirSync("docs/screens", { recursive:true });
  await logo(384).png({palette:true,quality:100}).toFile("extension/icons/logo.png");
  for (const n of sizes) {
    const input = await logo(n).png().toBuffer();
    fs.writeFileSync("extension/icons/"+n+".png",input);
    const pixels = await sharp(input).removeAlpha().raw().toBuffer();
    const green = (x,y) => pixels[3*(Math.floor(y*n)*n+Math.floor(x*n))+1];
    assert.ok(green(.40,.30)<100 && green(.25,.72)<100 && green(.75,.78)<100,
      "Missing MTU initials at "+n+"px");
    assert.ok(green(.08,.30)>230 && green(.92,.30)>230, "Expected white space beside M");
    for (const i of [0,1]) {
      layers.push({input, left:x, top:i*152+76-n/2});
    }
    x += n+24;
  }
  const strip = background => sharp({create:{width:x,height:152,channels:3,background}}).png().toBuffer();
  await sharp({create:{width:x,height:304,channels:3,background:light}})
    .composite([{input:await strip(dark),left:0,top:152},...layers])
    .png().toFile("docs/screens/icons.png");
})()
