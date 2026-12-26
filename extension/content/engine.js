(() => {
  "use strict";
  const mark = "data-mtu-part";
  const clean = "data-mtu-clean";
  const pending = "data-mtu-pending";

  // A site supplies an independently validated mount, page detector and candidate resolver.
  mtu.start = adapter => {
    let page, mount, active = false, frame = 0, full = false, checkPage = false;
    const dirty = new Set(), added = new Set(), marked = new Map();
    const structure = new MutationObserver(() => schedule(true));
    const observer = new MutationObserver(collect);
    const resize = new ResizeObserver(updateCart);
    const attributes = [...new Set(["class","style","hidden","disabled","open","inert","tabindex",
      "href","target","role","title","aria-hidden","aria-label","aria-disabled","contenteditable",
      "aria-describedby","aria-labelledby","aria-live","aria-modal","onclick","download","alt",
      ...adapter.attributes])];
    function stamp(el, key, value) {
      // Do not claim a pre-existing attribute, even on a recognised element.
      if (el.hasAttribute(key) && marked.get(el)?.key !== key) return;
      if (el.getAttribute(key) !== value) el.setAttribute(key, value);
      marked.set(el, {key,value});
    }
    function clear(el) {
      const saved = marked.get(el);
      if (saved && el.getAttribute(saved.key) === saved.value) el.removeAttribute(saved.key);
      marked.delete(el);
    }
    // Cover the first paint while the setting and the page structure arrive.
    // An unrecognised page is always shown after one second.
    let timer;
    function reveal() {
      clearTimeout(timer);
      document.documentElement?.removeAttribute(pending);
    }
    function restore() {
      resize.disconnect();
      page?.cleanup?.();
      for (const el of marked.keys()) clear(el);
      page = null;
    }
    function cancel() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      full = checkPage = false;
      dirty.clear();
      added.clear();
    }
    function schedule(detect = false, all = false) {
      if (!active) return;
      checkPage ||= detect;
      full ||= all;
      if (!frame) frame = requestAnimationFrame(flush);
    }
    function updateCart(event) {
      if (!active) return;
      if (page?.controls && !page.floating) {
        if (!event || event.type==="scroll") return;
        for (const control of page.controls) dirty.add(control);
        schedule();
        return;
      }
      if (!page?.floating) return;
      dirty.add(page.floating);
      schedule();
    }
    function collect(records) {
      try {
        for (const r of records) {
          const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
          if (!el) continue;
          // An unknown page can become valid after a late render or dialog dismissal.
          if (adapter.skip?.(r,el,page)) continue;
          if (!page || (r.type === "childList" && !adapter.localChange?.(r,el)) || (r.type === "attributes" &&
              !adapter.localAttribute?.(r.attributeName,el))) checkPage = true;
          if (!page) continue;
          for (let p = el; p && p !== mount; p = p.parentElement) {
            if (p.matches(adapter.candidate) || marked.has(p)) dirty.add(p);
          }
          if (r.type === "attributes" && !adapter.localAttribute?.(r.attributeName,el)) added.add(el);
          for (const n of r.addedNodes) if (n.nodeType === 1) added.add(n);
          for (const n of r.removedNodes) {
            if (n.nodeType === 1) for (const m of marked.keys()) if (n.contains(m)) dirty.add(m);
          }
          for (const n of page.dependencies(el,r)) if (n) dirty.add(n);
        }
        updateCart();
        if (checkPage || dirty.size || added.size) schedule();
      } catch { restore(); schedule(true, true); }
    }
    function bind() {
      const next = adapter.mount();
      structure.disconnect();
      // Observe only direct child replacement along the path, never a document-wide subtree.
      for (let el = next?.parentElement || document.body || document.documentElement; el; el = el.parentElement) {
        structure.observe(el, {childList:true,attributes:true,attributeFilter:["lang","dir","inert"]});
      }
      // Dialogs can arrive inside a shared container next to the page.
      for (const el of document.body?.children || []) {
        if (!el.contains(next) && !el.matches("script,style,link")) structure.observe(el, {childList:true});
      }
      if (next && adapter.portals) {
        for (const portal of document.querySelectorAll(adapter.portals)) {
          if (!next.contains(portal)) structure.observe(portal, {attributes:true,
            attributeFilter:["open","class","style","hidden","aria-hidden","aria-modal","role"]});
        }
      }
      if (mount === next) return;
      observer.disconnect();
      restore();
      mount = next;
      if (mount) observer.observe(mount, {subtree:true, childList:true, characterData:true,
        attributes:true, attributeFilter:attributes});
    }
    function classify(el) {
      if (el === page.root) return;
      try {
        const role = (page.root.contains(el) || page.header?.contains(el)) &&
          !el.closest("dialog,[role=dialog],[aria-modal=true]") && page.role(el);
        const result = role && mtu.classify(el, role, page);
        if (result) stamp(el, mark, result);
        else clear(el);
      } catch { clear(el); }
    }
    function flush() {
      frame = 0;
      if (!active) return;
      try {
        if (checkPage || !page) {
          bind();
          const next = mount && adapter.detect(mount);
          if (!next) { restore(); return; }
          if (page?.root !== next.root || page?.header !== next.header || page?.identity !== next.identity) {
            restore();
            full = true;
          }
          if (next.controls) {
            const previous=page?.controls || [];
            if (previous.length!==next.controls.length || previous.some((n,i)=>n!==next.controls[i])) {
              for (const node of previous) resize.unobserve(node);
              for (const node of next.controls) {
                resize.observe(node);
                dirty.add(node);
              }
            }
          }
          if (page?.cart !== next.cart) {
            resize.disconnect();
            if (next.cart) resize.observe(next.cart);
          }
          page = next;
        }
        if (!page) return;
        if (full) {
          for (const el of marked.keys()) dirty.add(el);
          added.clear();
          added.add(page.root);
          if (page.header) added.add(page.header);
        }
        for (const el of added) {
          if (!el.isConnected || added.has(el.parentElement)) continue;
          if (el.matches(adapter.candidate)) dirty.add(el);
          for (const n of el.querySelectorAll(adapter.candidate)) dirty.add(n);
        }
        stamp(page.root, clean, "");
        for (const el of dirty) classify(el);
        page.decorate?.(dirty,full);
        reveal();
      } catch { restore(); }
      finally { dirty.clear(); added.clear(); checkPage = full = false; }
    }
    function route() {
      cancel();
      // Retain the current paint through same-document transitions. Clear
      // immediately on excluded paths, before any new form can be styled.
      if (!adapter.accepts?.()) { restore(); reveal(); }
      schedule(true, true);
    }
    function set(enabled) {
      if (!enabled) {
        active = false;
        reveal();
        cancel();
        structure.disconnect();
        observer.disconnect();
        mount = null;
        restore();
        for (const event of ["pageshow","popstate","hashchange"]) window.removeEventListener(event,route);
        window.navigation?.removeEventListener("currententrychange",route);
        window.removeEventListener("resize",updateCart);
        window.removeEventListener("scroll",updateCart,true);
        return;
      }
      if (!active) {
        active = true;
        for (const event of ["pageshow","popstate","hashchange"]) window.addEventListener(event,route);
        window.navigation?.addEventListener("currententrychange",route);
        window.addEventListener("resize",updateCart);
        window.addEventListener("scroll",updateCart,{capture:true,passive:true});
      }
      checkPage = full = true;
      if (!frame && document.documentElement) flush();
      else schedule(true,true);
    }
    if (adapter.accepts?.()) {
      document.documentElement?.setAttribute(pending,"");
      timer = setTimeout(reveal,1000);
    }
    return set;
  };
})();
