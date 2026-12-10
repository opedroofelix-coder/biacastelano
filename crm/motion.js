/* =====================================================================
   CRM — animações "Seda": suaves e elegantes (desliza e esmaece, molas macias).
   Usa a biblioteca Motion grátis (MIT), carregada do CDN pelo index.html.
   Não muda dados nem o comportamento do CRM: só observa a página e anima o que aparece.
   - Quem pediu "reduzir movimento" no sistema (prefers-reduced-motion) não vê nada disso.
   - /crm/?motion=off desliga neste navegador; /crm/?motion=on liga de novo.
   ===================================================================== */
(function () {
  "use strict";
  var M = window.Motion;
  if (!M || !document.documentElement.dataset.motion) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // ritmo da Seda
  var EASE = "cubic-bezier(.22,1,.36,1)", DUR = 560, DY = 14, STEP = 38;
  var PRESS = 0.97, PRESS_SPRING = { stiffness: 500, damping: 30 };
  var PANEL = { stiffness: 260, damping: 32 }, NAV = { stiffness: 380, damping: 36 };
  var NUM = 0.9;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // anima um número e entrega cada valor (assim as molas não brigam com os transform do CSS)
  function tween(from, to, opts, fn) { return M.animate(from, to, Object.assign({}, opts, { onUpdate: fn })); }
  function spring(o) { return Object.assign({ type: "spring" }, o); }

  var st = document.createElement("style");
  st.textContent = [
    // a ficha do casal passa a ser animada aqui (sem a transição do CSS)
    "html[data-motion] .drawer{transition:none;transform:none!important}",
    // pílula do menu que desliza até a tela escolhida
    "html[data-motion] .nav{position:relative}",
    "html[data-motion] .nav button{position:relative;z-index:1}",
    "html[data-motion] .nav button.on{background:transparent;box-shadow:none}",
    ".mx-ind{position:absolute;left:0;top:0;height:42px;border-radius:999px;background:var(--act-bg);box-shadow:var(--glass-hi);z-index:0;pointer-events:none;opacity:0}"
  ].join("\n");
  document.head.appendChild(st);

  // ---------- entrada de elementos ----------
  var visto = new WeakSet();
  function enter(els, atraso) {
    els = els.filter(function (el) { return el && !visto.has(el) && el.offsetParent !== null; }).slice(0, 48);
    els.forEach(function (el, i) {
      visto.add(el);
      el.animate([{ opacity: 0, translate: "0 " + DY + "px" }, { opacity: 1, translate: "0 0" }],
        { duration: DUR, delay: (atraso || 0) + i * STEP, easing: EASE, fill: "backwards" });
    });
  }
  var LIST = ".evrow,.deal,.task,.mini-row,.cl-cp,.ti,.wed-row,tbody tr";
  function cards(root) { return $$(".kpi,.card", root).filter(function (el) { return !el.closest(".mbox,.drawer"); }); }

  // números dos cartões de cima contam do zero
  function contar(root) {
    $$(".kpi .val", root).forEach(function (el) {
      var tn = el.firstChild; if (!tn || tn.nodeType !== 3) return;
      var m = /^(\s*)(\d{1,6})(\s*)$/.exec(tn.nodeValue); if (!m) return;
      var alvo = +m[2]; if (!alvo) return;
      tween(0, alvo, { duration: NUM, ease: [0.22, 1, 0.36, 1] }, function (v) { tn.nodeValue = m[1] + Math.max(0, Math.round(v)) + m[3]; });
    });
  }

  // ---------- troca de tela ----------
  var ent = 0, atual = null;
  function entrouTela(sec) {
    atual = sec; ent = Date.now();
    enter(cards(sec)); enter($$(LIST, sec), 120); contar(sec);
    indicador();
  }
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) { if (!m.target.hidden && /^view-/.test(m.target.id)) entrouTela(m.target); });
  });
  $$("section.wrap[id^='view-']").forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ["hidden"] }); });
  // os dados chegam depois da troca de tela: o que for desenhado até 1,6 s depois também entra animado
  new MutationObserver(function (muts) {
    if (!atual || Date.now() - ent > 1600) return;
    var novos = [];
    muts.forEach(function (m) {
      if (!atual.contains(m.target)) return;
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.matches && n.matches(LIST)) novos.push(n);
        novos = novos.concat($$(LIST, n));
      });
    });
    if (novos.length) enter(novos);
  }).observe(document.body, { childList: true, subtree: true });
  // primeira tela depois do login
  new MutationObserver(function (_, obs) {
    var app = $("#app"); if (!app || app.hidden) return;
    var s = $$("section.wrap[id^='view-']").filter(function (x) { return !x.hidden; })[0];
    if (s) { setTimeout(function () { entrouTela(s); }, 50); obs.disconnect(); }
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden"] });

  // ---------- pílula do menu ----------
  var ind = null, indX = null, indW = null;
  function indicador() {
    var nav = $("#nav"), b = $("#nav button.on"); if (!nav || !b) return;
    if (!ind) { ind = document.createElement("span"); ind.className = "mx-ind"; nav.insertBefore(ind, nav.firstChild); }
    var x = b.offsetLeft, w = b.offsetWidth;
    ind.style.top = b.offsetTop + "px"; ind.style.height = b.offsetHeight + "px";
    if (indX == null) { indX = x; indW = w; ind.style.translate = x + "px 0"; ind.style.width = w + "px"; ind.style.opacity = 1; return; }
    var x0 = indX, w0 = indW; indX = x; indW = w;
    tween(0, 1, spring(NAV), function (p) { ind.style.translate = (x0 + (x - x0) * p) + "px 0"; ind.style.width = (w0 + (w - w0) * p) + "px"; });
  }
  window.addEventListener("resize", function () { indX = null; indicador(); });

  // ---------- botões afundam de leve no toque ----------
  var BTN = ".btn,.iconbtn,.nav button,.wa-msg,.seg button,.avatar";
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(BTN); if (!b) return;
    tween(1, PRESS, { duration: 0.12 }, function (v) { b.style.scale = v; });
    var solta = function () {
      document.removeEventListener("pointerup", solta); document.removeEventListener("pointercancel", solta);
      tween(parseFloat(b.style.scale) || PRESS, 1, spring(PRESS_SPRING), function (v) { b.style.scale = v; });
    };
    document.addEventListener("pointerup", solta); document.addEventListener("pointercancel", solta);
  }, true);

  // ---------- ficha do casal (painel lateral) com mola macia ----------
  var dr = $("#drawer");
  if (dr) {
    var aberto = dr.classList.contains("on"), pos = aberto ? 0 : 100, anim = null;
    dr.style.translate = pos + "% 0";
    new MutationObserver(function () {
      var on = dr.classList.contains("on"); if (on === aberto) return; aberto = on;
      if (anim) anim.stop();
      anim = tween(pos, on ? 0 : 100, spring(PANEL), function (v) { pos = v; dr.style.translate = v + "% 0"; });
      if (on) setTimeout(function () {
        var els = $$(".dr-head,.ti,.mini-row,.block-t", dr); els.forEach(function (el) { visto.delete(el); }); enter(els, 80);
      }, 30);
    }).observe(dr, { attributes: true, attributeFilter: ["class"] });
  }

  // ---------- janelas de formulário ----------
  var ov = $("#formOv");
  if (ov) new MutationObserver(function () {
    if (!ov.classList.contains("on")) return; var box = $(".mbox", ov);
    ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    tween(0.97, 1, spring(PANEL), function (v) { box.style.scale = v; });
    box.animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: EASE });
  }).observe(ov, { attributes: true, attributeFilter: ["class"] });

  // ---------- menus (Novo e avatar) ----------
  $$(".menu").forEach(function (mn) {
    new MutationObserver(function () {
      if (!mn.classList.contains("on")) return;
      mn.animate([{ opacity: 0, scale: 0.96, translate: "0 -6px" }, { opacity: 1, scale: 1, translate: "0 0" }], { duration: 260, easing: EASE });
      var itens = $$("button,a", mn); itens.forEach(function (x) { visto.delete(x); }); enter(itens, 40);
    }).observe(mn, { attributes: true, attributeFilter: ["class"] });
  });

  // ---------- "feito" / "pular" nos lembretes: a linha desliza para fora antes de sumir ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#annivs [data-marco][data-v]"); if (!b || !b.dataset.v) return;
    var row = b.closest(".evrow"); if (!row) return;
    var clone = row.cloneNode(true), r = row.getBoundingClientRect();
    clone.style.cssText = "position:fixed;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;margin:0;z-index:50;pointer-events:none;background:var(--solid);border-radius:12px";
    document.body.appendChild(clone);
    clone.animate([{ opacity: 1 }, { opacity: 0, translate: "24px 0" }], { duration: 420, easing: EASE, fill: "forwards" })
      .onfinish = function () { clone.remove(); };
  }, true);
})();
