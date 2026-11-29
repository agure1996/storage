/* nlmic.js: "say it back" for any Dutch text. Shared by Uitspraak and Luisteren.
   NLMic.listen(target, outEl, btn) records you in nl-NL, then shows what Edge heard, a match score and the words you missed.
   Needs app mode (WordNomad.bat) so Edge lets the page use the microphone. */
(function () {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  var norm = function (s) { return String(s || "").toLowerCase().replace(/[.,!?;:"'()¿¡…-]/g, " ").replace(/\s+/g, " ").trim(); };
  function lev(a, b) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function sim(a, b) { a = norm(a); b = norm(b); if (!a && !b) return 1; return 1 - lev(a, b) / Math.max(a.length, b.length); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function blocked() {
    return location.protocol === "file:"
      ? "Microphone blocked for files. Double-click <b>WordNomad.bat</b> in your Nederlands folder to open app mode, where the mic works."
      : "Microphone blocked. Click the lock or mic icon in the address bar, allow the microphone, and try again.";
  }
  function log(target, ok) {
    try { var L = JSON.parse(localStorage.getItem("oef.log") || "[]");
      L.push({ t: Date.now(), m: "spreken", l: norm(target).indexOf(" ") > 0 ? "sentences" : "words", ok: !!ok });
      localStorage.setItem("oef.log", JSON.stringify(L.slice(-800))); } catch (e) {}
  }
  function show(target, alts, out) {
    var best = alts[0] || "", bs = -1;
    alts.forEach(function (a) { var s = sim(target, a); if (s > bs) { bs = s; best = a; } });
    var pct = Math.round(Math.max(0, bs) * 100);
    var heardW = norm(best).split(" ");
    var words = String(target).split(/\s+/).map(function (w) {
      var k = norm(w); if (!k) return esc(w);
      var hit = heardW.some(function (h) { return h === k || (k.length > 3 && sim(h, k) >= .75); });
      return hit ? esc(w) : '<span style="color:var(--bad,#b91c1c);text-decoration:underline wavy;text-underline-offset:3px">' + esc(w) + "</span>";
    }).join(" ");
    var col = pct >= 90 ? "var(--good,#15803d)" : pct >= 70 ? "var(--accent,#1f4fa3)" : "var(--bad,#b91c1c)";
    var verdict = pct >= 90 ? "Goed!" : pct >= 70 ? "Close." : "Not quite.";
    out.innerHTML = '<div style="display:grid;gap:4px;font-size:.92rem">' +
      '<div><b style="color:' + col + '">' + verdict + " " + pct + '% match</b></div>' +
      '<div style="color:var(--muted,#5b6577)">Edge heard: <i lang="nl">' + esc(best || "(nothing)") + "</i></div>" +
      (pct < 100 ? '<div>Check: <span lang="nl">' + words + "</span></div>" : "") + "</div>";
    log(target, pct >= 70);
  }
  window.NLMic = {
    supported: !!SR,
    listen: function (target, out, btn) {
      if (!SR) { out.innerHTML = "This browser can't check speech. Use Microsoft Edge."; return; }
      if (rec) { try { rec.abort(); } catch (e) {} }
      try { speechSynthesis.cancel(); } catch (e) {}
      rec = new SR(); rec.lang = "nl-NL"; rec.maxAlternatives = 5; rec.interimResults = false;
      if (btn) btn.classList.add("live");
      out.innerHTML = '<span style="color:var(--muted,#5b6577)">Listening… say it now.</span>';
      rec.onresult = function (e) { show(target, Array.prototype.map.call(e.results[0], function (a) { return a.transcript; }), out); };
      rec.onerror = function (e) {
        out.innerHTML = e.error === "not-allowed" || e.error === "service-not-allowed" ? blocked()
          : e.error === "no-speech" ? "Didn't hear anything. Press the mic and try again."
          : e.error === "network" ? "Speech check needs internet. Check your connection." : "Couldn't listen (" + esc(e.error) + "). Try again.";
      };
      rec.onend = function () { if (btn) btn.classList.remove("live"); };
      try { rec.start(); } catch (e) { if (btn) btn.classList.remove("live"); }
    }
  };
  var css = document.createElement("style");
  css.textContent = ".nlmic{display:inline-grid;place-items:center;cursor:pointer}.nlmic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}" +
    ".nlmic.live{background:var(--bad,#b91c1c)!important;color:#fff!important;border-color:var(--bad,#b91c1c)!important;animation:nlmicp 1.2s infinite}" +
    "@keyframes nlmicp{50%{opacity:.6}}@media (prefers-reduced-motion:reduce){.nlmic.live{animation:none}}";
  document.head.appendChild(css);
  window.NLMic.icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
})();
