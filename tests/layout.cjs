const assert = require("node:assert/strict");
module.exports = async ({open,url,popup,screenshots}) => {
  const p=await open(url);
  const zoom=async factor=>{
    await p.bringToFront();
    const got=await popup.evaluate(async z=>{
      const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
      await chrome.tabs.setZoom(tab.id,z);
      return chrome.tabs.getZoom(tab.id);
    },factor);
    assert.equal(got,factor);
  };
  await p.emulateMedia({reducedMotion:"reduce"});
  for (const width of [1920,1280,768]) {
    await p.setViewportSize({width,height:1000});
    for (const z of [1,2]) {
      await zoom(z);
      await p.waitForFunction(w=>innerWidth===w,width/z);
      for (const view of ["original","clean"]) {
        if ((await p.locator("[data-mtu-clean]").count()>0)!==(view==="clean")) await p.click("#clean");
        await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
        const issues=await p.evaluate(({view,width})=>{
          const list=[];
          const rect=el=>el.getBoundingClientRect();
          if (document.documentElement.scrollWidth>innerWidth) list.push("horizontal scroll");
          if (document.querySelector("[data-sku]").hasAttribute("data-mtu-clean")!==(view==="clean")) list.push("state");
          if (!document.querySelector("[value=S]").checked) list.push("size");
          if (document.getAnimations().length) list.push("motion");
          const visible = el=>el.getClientRects().length && !el.matches(".sr,input,svg,*[hidden]");
          const parts = document.querySelectorAll("[data-slot],#sizes label,select,button,header,nav,.bar,.options,#reviews article");
          for (const el of parts) {
            if (!visible(el)) continue;
            const b=rect(el);
            if (b.left<-.5 || b.right>innerWidth+.5 || el.scrollWidth>el.clientWidth+2 && el.clientWidth>0) list.push("overflow "+(el.dataset.slot||el.id||el.tagName));
          }
          for (const parent of document.querySelectorAll("main,[data-slot=summary],.options,.bar,#thumbs,header")) {
            const boxes=[...parent.children].filter(visible).map(rect);
            boxes.forEach((a,i)=>{
              for (const b of boxes.slice(i+1)) {
                if (Math.min(a.right,b.right)>Math.max(a.left,b.left)+1 && Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1) list.push("overlap "+(parent.dataset.slot||parent.className||parent.tagName));
              }
            });
          }
          // Sample the actual foreground and first opaque background of key product text.
          function luminance(rgb) {
            const v=rgb.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>v/255)
              .map(v=>v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
            return v[0]*.2126+v[1]*.7152+v[2]*.0722;
          }
          for (const el of document.querySelectorAll("#price,#buy,h1,[data-slot=minimum],[data-slot=delivery],[data-slot=rating],[data-slot=seller],aside,#reviews article")) {
            let parent=el;
            while (parent.parentElement && getComputedStyle(parent).backgroundColor==="rgba(0, 0, 0, 0)") parent=parent.parentElement;
            const a=luminance(getComputedStyle(el).color), b=luminance(getComputedStyle(parent).backgroundColor);
            if ((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5) list.push("contrast "+el.tagName);
          }
          const box=slot=>rect(document.querySelector('[data-slot="'+slot+'"]'));
          if (view==="clean") {
            if (box("app").height || box("popular").width || box("discount").width || box("similar").height) list.push("promotion space");
            if ((width>900)!==(box("summary").left>box("gallery").left)) list.push("columns");
            if (box("sheet").width>1240) list.push("max width");
          }
          return list;
        },{view,width:width/z});
        if (issues.length) await p.screenshot({path:"test-results/failure.png",fullPage:true});
        assert.deepEqual(issues,[],[view,width,z,issues].join(" "));
        if (z===1 && width===1280) await p.screenshot({path:screenshots+"/"+view+".png",fullPage:true});
        if (view==="clean") {
          const cdp=await p.context().newCDPSession(p);
          // Capture the actual viewport. Full-page clipping uses unzoomed pixels in this driver.
          for (const part of z===2 ? ["top","summary"] : ["top"]) {
            if (part==="summary") await p.locator("[data-slot=summary]").evaluate(el=>el.scrollIntoView());
            const {data}=await cdp.send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
            require("node:fs").writeFileSync("test-results/clean-"+width+"-"+z+"-"+part+".png",Buffer.from(data,"base64"));
            await p.evaluate(()=>scrollTo(0,0));
          }
          await cdp.detach();
        }
      }
    }
    await zoom(1);
  }
  await p.close();
};
