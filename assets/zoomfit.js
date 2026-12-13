/* Wide-screen sizing that works with the browser's own zoom.
   On wide windows the site draws itself larger (1.25 from 1800px, 1.5 from 2300px, 1.75 from 3000px, 2 from 3600px).
   Browser zoom makes the window look narrower, which used to switch that enlargement off, so 110% looked smaller than 100%.
   Here the enlargement is worked out from the real window size, with the browser zoom taken out, and the browser zoom then
   applies on top as normal. Chromium browsers (Chrome, Edge, Brave, Opera) let the zoom be measured; where it cannot be
   measured the enlargement follows a gentle slope instead, so zooming in always makes the page bigger.
   The homepages carry an inline copy of this file in their head; keep the copies in step. */
(function () {
  var d = document.documentElement;
  if (!(window.CSS && CSS.supports && CSS.supports('zoom', '1'))) return;
  var PRESETS = [0.25, 1 / 3, 0.5, 2 / 3, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
  var RAMP = [[1400, 1], [1900, 1.25], [2400, 1.5], [3000, 1.75], [3600, 2]];
  var chromium = false, bz = 0, lastDpr = 0, KEY = 'cf-bz';
  /* A page that has only just started loading cannot always measure the browser zoom yet (the outer window width reads 0
     for a moment), so the last good reading is carried from page to page and used until a fresh one is available. */
  try { var saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (saved && saved.z > 0 && saved.d > 0) { bz = saved.z; lastDpr = saved.d; } } catch (e) {}
  try { chromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some(function (b) { return /Chromium/.test(b.brand); })); } catch (e) {}

  function snap(r) {
    for (var i = 0; i < PRESETS.length; i++) if (Math.abs(r / PRESETS[i] - 1) < 0.03) return PRESETS[i];
    return 0;
  }
  /* Browser zoom: in Chromium the outer window width ignores zoom and the inner width does not. A side panel or vertical
     tabs also narrow the inner width, so a reading only counts when it lands on one of the browser's zoom steps and leaves
     a sensible screen scale; otherwise the last good reading is kept, moved on by any change in pixel ratio. */
  function browserZoom() {
    if (!chromium) return 0;
    var dpr = window.devicePixelRatio || 1;
    var p = (window.outerWidth && window.innerWidth) ? snap(window.outerWidth / window.innerWidth) : 0;
    if (p && dpr / p > 0.98) bz = p;
    else if (bz && lastDpr && dpr !== lastDpr) bz = snap(bz * dpr / lastDpr) || bz * dpr / lastDpr;
    lastDpr = dpr;
    if (bz) { try { sessionStorage.setItem(KEY, JSON.stringify({ z: bz, d: dpr })); } catch (e) {} }
    return bz;
  }
  /* the same steps the stylesheet uses, applied to the real window size */
  function steps(w, h) {
    return w >= 3600 && h >= 1500 ? 2 : w >= 3000 && h >= 1190 ? 1.75 : w >= 2300 && h >= 1020 ? 1.5 : w >= 1800 && h >= 850 ? 1.25 : 1;
  }
  /* fallback: a gentle slope through the same values, never steep enough to cancel out browser zoom */
  function ramp(w, h) {
    var z = 2;
    if (w <= RAMP[0][0]) z = 1;
    else for (var i = 1; i < RAMP.length; i++) if (w <= RAMP[i][0]) {
      z = RAMP[i - 1][1] + (RAMP[i][1] - RAMP[i - 1][1]) * (w - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0]);
      break;
    }
    return Math.max(1, Math.min(z, 1 + (h - 600) / 1000));
  }
  function fit() {
    var w = window.innerWidth, h = window.innerHeight, b = browserZoom();
    /* The slope is the floor: a measured zoom may make the page larger than the slope would, never smaller, so the page
       is the same size whether or not the browser zoom could be measured at that moment. */
    var z = b ? Math.max(steps(w * b, h * b), ramp(w, h)) : ramp(w, h);
    z = Math.round(z * 1000) / 1000;
    d.style.zoom = z;
    d.style.setProperty('--pz', z);
    d.classList.add('zj');
    d.classList.toggle('pz', z > 1);
    d.setAttribute('data-fit', (b ? 'browser ' + Math.round(b * 100) + '%' : 'slope') + ', page ' + z);
  }
  fit();
  /* measure again once the window can be measured, and whenever the page is shown again */
  if (chromium && !window.outerWidth) { var tries = 0, again = function () { if (window.outerWidth || ++tries > 40) fit(); else setTimeout(again, 25); }; setTimeout(again, 0); }
  document.addEventListener('DOMContentLoaded', fit);
  window.addEventListener('load', fit);
  window.addEventListener('pageshow', fit);
  var queued = 0;
  window.addEventListener('resize', function () {
    if (!queued) queued = requestAnimationFrame(function () { queued = 0; fit(); });
  });
})();
