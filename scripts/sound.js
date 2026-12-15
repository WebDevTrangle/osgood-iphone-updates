    (() => {
      // osg-v:2.12a
      if (window.__osgSound) return; window.__osgSound = 1;
      if (!/^\/artifact\//.test(location.pathname)) return;
      // The app shows ONLY Osgood's page: everything claude.ai draws (top bar, buttons, the speaker
      // circle) is made invisible. claude.ai's permission dialogs stay visible.
      // claude.ai plays Claude's voice only after a REAL tap on its "Unmute read aloud" button, so that
      // button (invisible) is laid exactly over Osgood's own "Speak replies" control, wherever the page has
      // it: tapping Speak replies IS that tap.
      const css = `
        html.osg-only, html.osg-only body { background: #000 !important; }
        html.osg-only body * { visibility: hidden !important; }
        html.osg-only iframe,
        html.osg-only [role=dialog], html.osg-only [role=dialog] *,
        html.osg-only [role=alertdialog], html.osg-only [role=alertdialog] * { visibility: visible !important; }
        html.osg-only .osg-sound { visibility: visible !important; opacity: 1 !important; position: fixed !important; margin: 0 !important; transform: none !important; z-index: 2147483647 !important; background: transparent !important; box-shadow: none !important; border-color: transparent !important; min-width: 0 !important; max-width: none !important; min-height: 0 !important; max-height: none !important; pointer-events: auto !important; }
        html.osg-only .osg-sound * { visibility: visible !important; opacity: 1 !important; }
        html.osg-only .osg-anc { visibility: visible !important; background: transparent !important; border-color: transparent !important; box-shadow: none !important; }
      `;
      const add = () => {
        // claude.ai's security policy blocks added <style> tags; a constructed style sheet is allowed.
        if (!window.__osgSheet) { try { const ss = new CSSStyleSheet(); ss.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, ss]; window.__osgSheet = ss; } catch (e) {} }
        else if (!document.adoptedStyleSheets.includes(window.__osgSheet)) { document.adoptedStyleSheets = [...document.adoptedStyleSheets, window.__osgSheet]; }
        document.documentElement.classList.add('osg-only');
      };
      add();
      const post = x => { try { window.webkit.messageHandlers.osgoodAudio.postMessage(Object.assign({ ev: 'sound_btn', host: location.host }, x)); } catch (e) {} };
      const SEL = 'button,[role=button],[role=switch],[role=checkbox]';
      const label = el => [el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('data-testid')].filter(Boolean).join(' ').trim().slice(0, 80);
      const isSound = el => /read aloud|unmute|\bmute\b|sound|\bstop\b|pause|speaking|playing|voice/i.test(label(el));
      // 2.12a: claude.ai only talks while its own controls are on screen. They are drawn fully visible, but only
      // under the app's solid black bottom bar (the app draws over the page there), so Trangle never sees them.
      const isToggle = el => /^(un)?mute read aloud/i.test(label(el));
      const seen = new Set();
      const logCtl = () => { for (const el of document.querySelectorAll(SEL)) { const l = label(el) || (el.textContent || '').trim().slice(0, 40); if (!l || seen.has(l) || seen.size > 60) continue; seen.add(l); post({ ev: 'ctl', label: l, vis: !!(el.checkVisibility && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) }); } };
      let lastLog = '';
      // The page reports where its "Speak replies" control is (inside the Osgood frame); the switch is laid
      // exactly over it. With no report, or the control scrolled out of view, the switch is parked off-screen.
      let pill = null, lastOn = null, lastSrc = 'x';
      addEventListener('message', e => {
        const d = e.data && e.data.osgoodPill; if (!d) return;
        let h = ''; try { h = new URL(e.origin).host; } catch (x) {}
        if (!/\.claudeusercontent\.com$/.test(h)) return;
        pill = d; place();
      });
      const place = () => {
        const f = document.querySelector('iframe'); if (!f) return;
        const fb = f.getBoundingClientRect(); if (!fb.width || !fb.height) return;
        let tl = -2000, tt = -2000, W = 46, H = 38;
        // The app's bottom bar (2.8+) is 78 tall at the bottom of the page view; its Speak replies spot is
        // 112 x 44, 10 from the left, centered in the bar. Use the app's own report when it arrives,
        // otherwise this fixed spot.
        const T = (window.__osgTarget && window.__osgTarget.w > 8) ? window.__osgTarget : { x: 10, y: innerHeight - 61, w: 112, h: 44, fixed: 1 };
        if (T.fixed !== lastSrc) { lastSrc = T.fixed; post({ ev: 'target_src', src: T.fixed ? 'fixed' : 'app', ih: innerHeight, iw: innerWidth }); }
        if (T && T.w > 8 && T.h > 8) {
          // 2.8+: the app's own "Speak replies" spot in the bottom bar (page coordinates).
          tl = T.x; tt = T.y; W = T.w; H = T.h;
        } else if (pill && pill.w > 8 && pill.h > 8) {
          const k = pill.vw ? fb.width / pill.vw : 1;
          const x = fb.left + pill.x * k, y = fb.top + pill.y * k, w = pill.w * k, hh = pill.h * k;
          if (y >= fb.top && y + hh <= fb.bottom && x >= fb.left && x + w <= fb.right) { tl = Math.round(x); tt = Math.round(y); W = Math.round(w); H = Math.round(hh); }
        }
        for (const el of document.querySelectorAll(SEL)) {
          if (!isSound(el) || el.closest('[role=dialog],[role=alertdialog]')) continue;
          el.classList.add('osg-sound');
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) a.classList.add('osg-anc');
          // The sound switch goes on the Speak replies spot; any other audio control (Stop, Pause) goes under the
          // right side of the bar, where the bar swallows taps.
          const tog = isToggle(el);
          const bx = tog ? tl : innerWidth - 58, by = tog ? tt : innerHeight - 61, bw = tog ? W : 48, bh = tog ? H : 44;
          // Set the box, then correct for any ancestor that shifts "fixed" positioning.
          let l = bx, t = by;
          for (let i = 0; i < 3; i++) {
            el.style.setProperty('left', l + 'px', 'important'); el.style.setProperty('top', t + 'px', 'important');
            el.style.setProperty('right', 'auto', 'important'); el.style.setProperty('bottom', 'auto', 'important');
            el.style.setProperty('width', bw + 'px', 'important'); el.style.setProperty('height', bh + 'px', 'important');
            const r = el.getBoundingClientRect(); const dx = bx - r.left, dy = by - r.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) break;
            l += dx; t += dy;
          }
          if (!tog) continue;
          const on = /^mute read aloud/i.test(label(el));
          if (on !== lastOn) { lastOn = on; post({ ev: 'sound_state', on }); }
          const r = el.getBoundingClientRect();
          const msg = label(el) + '|' + Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + 'x' + Math.round(r.height);
          if (msg !== lastLog && tl > -2000) { lastLog = msg; post({ label: label(el), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), wantX: tl, wantY: tt }); }
        }
      };
      window.__osgPlace = place;
      const scan = () => { add(); place(); logCtl(); };
      setTimeout(scan, 0);
      new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label', 'aria-pressed', 'aria-checked', 'title'] });
      addEventListener('resize', () => setTimeout(scan, 200));
      setInterval(place, 1000);
    })();
    
