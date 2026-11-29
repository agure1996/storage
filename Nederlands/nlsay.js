/* nlsay.js — hover a Dutch heading, button or link to see what it means and hear it.
   Shared by every page in this folder. Setting "nl.hoverSay": "0" = only show, otherwise also speak on hover. */
(function () {
  var GLOSS = {
    "nederlands": "Dutch", "overzicht": "overview", "oefenen": "to practise", "woordenschat": "vocabulary",
    "uitspraak": "pronunciation", "luisteren": "to listen", "kruiswoord": "crossword", "woordzoeker": "word search",
    "spelletjes": "games", "spreken": "to speak", "gesprek": "conversation", "gesprekspartner": "conversation partner",
    "ritme": "rhythm", "goedendag": "good day", "goedemorgen": "good morning", "goedemiddag": "good afternoon",
    "goedenavond": "good evening", "goedenacht": "good night", "bij de koffiebar": "at the coffee bar",
    "getallen": "numbers", "gevonden": "found", "horizontaal": "across", "verticaal": "down", "klinkers": "vowels",
    "kort of lang?": "short or long?", "opgelost": "solved", "vandaag": "today", "werkwoorden": "verbs",
    "woordenbank": "word bank", "woordenboek": "dictionary", "woordvolgorde": "word order",
    "zoek deze woorden": "find these words", "dictee": "dictation", "begrijpen": "to understand",
    "de": "the (de-word)", "het": "the (het-word)", "eerste woorden": "first words", "ik hoor het": "I hear it",
    "a1 behaald": "A1 achieved", "a2 behaald": "A2 achieved", "zinnen volgen": "following sentences",
    "situatie": "situation", "jezelf voorstellen": "introducing yourself", "op het werk": "at work",
    "bij de huisarts": "at the GP", "het weekend": "the weekend", "vrij gesprek": "free conversation", "café": "café"
  };
  var SEL = "h1,h2,h3,summary,button,a,.chip,.group,.eyebrow,.label,.name,[data-nl]";
  var on = true; try { on = localStorage.getItem("nl.hoverSay") !== "0"; } catch (e) {}
  addEventListener("message", function (e) { if (e.data && "nlHover" in e.data) on = e.data.nlHover !== "0"; });
  addEventListener("storage", function (e) { if (e.key === "nl.hoverSay") on = e.newValue !== "0"; });

  var voice = null;
  function pick() { try { var v = speechSynthesis.getVoices().filter(function (x) { return /^nl[-_]NL/i.test(x.lang); });
    voice = v.filter(function (x) { return /Fenna|Colette|Maarten/i.test(x.name); })[0] || v.filter(function (x) { return /Natural|Online/i.test(x.name); })[0] || v[0] || null; } catch (e) {} }
  pick(); try { speechSynthesis.addEventListener("voiceschanged", pick); } catch (e) {}
  var lastText = "", lastAt = 0;
  function say(t) {
    if (!voice || !t) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = voice.lang; u.rate = 0.9; speechSynthesis.speak(u); } catch (e) {}
    lastText = t; lastAt = Date.now();
  }

  // find the Dutch part of an element's label
  function dutchOf(el) {
    if (el.hasAttribute("data-nl")) { var t = el.getAttribute("data-nl") || el.textContent; return { nl: t.trim(), en: el.getAttribute("data-en") || "" }; }
    var txt = (el.innerText || "").trim(); if (!txt || txt.length > 90) return null;
    var parts = txt.split(/\n|:|·|\(|→|↗/);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim(), k = p.toLowerCase();
      if (GLOSS[k]) return { nl: p === p.toUpperCase() && p.length > 2 ? k.charAt(0).toUpperCase() + k.slice(1) : p, en: GLOSS[k] };
    }
    return null;
  }

  // tooltip
  var tip = document.createElement("div");
  tip.setAttribute("role", "tooltip");
  tip.style.cssText = "position:fixed;z-index:9999;display:none;align-items:center;gap:8px;padding:5px 10px 5px 5px;border-radius:999px;background:#141b2b;color:#fff;font:600 13px/1.2 'Atkinson Hyperlegible','Segoe UI',system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);pointer-events:auto;white-space:nowrap";
  tip.innerHTML = '<button type="button" aria-label="Hear it" style="all:unset;cursor:pointer;width:26px;height:26px;border-radius:50%;background:#2d5bd0;display:grid;place-items:center">' +
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>' +
    '<span class="nl" lang="nl" style="font-weight:700"></span><span class="en" style="color:#aab4c8;font-weight:400"></span>';
  var cur = null, hideT = 0, dwellT = 0;
  function attach() { if (!tip.parentNode && document.body) document.body.appendChild(tip); }
  tip.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); if (cur) say(cur.nl); });
  tip.addEventListener("mouseenter", function () { clearTimeout(hideT); });
  tip.addEventListener("mouseleave", function () { hide(); });
  function show(el, d) {
    attach(); cur = d;
    tip.querySelector(".nl").textContent = d.nl;
    tip.querySelector(".en").textContent = d.en ? "· " + d.en : "";
    tip.style.display = "flex";
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    var y = r.top - h - 8; if (y < 6) y = r.bottom + 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hide() { clearTimeout(hideT); hideT = setTimeout(function () { tip.style.display = "none"; cur = null; }, 220); }

  document.addEventListener("mouseover", function (e) {
    if (tip.contains(e.target)) return;
    var el = e.target.closest && e.target.closest(SEL);
    if (!el) return;
    var d = dutchOf(el); if (!d) return;
    clearTimeout(hideT); clearTimeout(dwellT);
    show(el, d);
    if (on) dwellT = setTimeout(function () { if (cur === d && !(d.nl === lastText && Date.now() - lastAt < 2500)) say(d.nl); }, 450);
    el.addEventListener("mouseleave", function lv() { el.removeEventListener("mouseleave", lv); clearTimeout(dwellT); hide(); });
  });
  addEventListener("scroll", function () { tip.style.display = "none"; }, true);
})();
