/* =====================================================================
   CRM — camada de animação (prévia). Usa a biblioteca Motion grátis (MIT),
   carregada do CDN pelo index.html SÓ quando a pessoa escolhe uma versão:
     ?motion=a  Seda    — suave e elegante (desliza e esmaece, molas macias)
     ?motion=b  Mola    — tátil, com quique (botões afundam, janelas pulam)
     ?motion=c  Cinema  — editorial (cortina entre telas, títulos que sobem, desfoque)
     ?motion=off        — desliga (é o padrão)
   A escolha fica salva neste navegador. Não muda dados nem o comportamento do CRM:
   só observa a página e anima o que aparece. Quem pediu "menos movimento" no
   sistema (prefers-reduced-motion) não vê nada disso.
   ===================================================================== */
(function () {
  "use strict";
  var M = window.Motion;
  var V = document.documentElement.dataset.motion;
  if (!M || !/^[abc]$/.test(V || "")) return;
  var REDUCE = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- perfis ----------
  var P = {
    a: { nome: "Seda",
      ease: "cubic-bezier(.22,1,.36,1)", dur: 560, dy: 14, blur: 0, scale: 1, step: 38,
      press: 0.97, pressSpring: { stiffness: 500, damping: 30 },
      panel: { stiffness: 260, damping: 32 }, modalFrom: 0.97, nav: { stiffness: 380, damping: 36 },
      num: 900 },
    b: { nome: "Mola",
      ease: "cubic-bezier(.34,1.56,.64,1)", dur: 620, dy: 22, blur: 0, scale: 0.94, step: 45,
      press: 0.9, pressSpring: { stiffness: 600, damping: 14 },
      panel: { stiffness: 320, damping: 22 }, modalFrom: 0.84, nav: { stiffness: 520, damping: 22 },
      num: 1100 },
    c: { nome: "Cinema",
      ease: "cubic-bezier(.16,1,.3,1)", dur: 900, dy: 34, blur: 10, scale: 1, step: 70,
      press: 0.98, pressSpring: { stiffness: 400, damping: 40 },
      panel: { stiffness: 180, damping: 30 }, modalFrom: 1, nav: { stiffness: 300, damping: 40 },
      num: 1400 }
  }[V];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // anima um número e entrega cada valor (molas sem brigar com os transform do CSS)
  function tween(from, to, opts, fn) { return M.animate(from, to, Object.assign({}, opts, { onUpdate: fn })); }
  function spring(o) { return Object.assign({ type: "spring" }, o); }

  // ---------- CSS da camada ----------
  var css = [
    // o painel lateral e o toast passam a ser animados aqui (sem a transição do CSS)
    "html[data-motion] .drawer{transition:none;transform:none!important}",
    "html[data-motion] .nav{position:relative}",
    "html[data-motion] .nav button{position:relative;z-index:1}",
    "html[data-motion] .nav button.on{background:transparent;box-shadow:none}",
    ".mx-ind{position:absolute;left:0;top:0;height:42px;border-radius:999px;background:var(--act-bg);box-shadow:var(--glass-hi);z-index:0;pointer-events:none;opacity:0}",
    // seletor de versão
    ".mx-pick{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:95;display:flex;gap:2px;align-items:center;padding:4px;border-radius:999px;background:var(--solid);border:1px solid var(--line);box-shadow:0 8px 30px rgba(20,15,10,.18);font:500 12px var(--sans)}",
    ".mx-pick span{padding:0 8px 0 6px;color:var(--muted)}",
    ".mx-pick a{padding:6px 10px;border-radius:999px;color:var(--ink-2);text-decoration:none}",
    ".mx-pick a.on{background:var(--act-bg);color:var(--act-fg)}",
    // Cinema: cortina e título que sobe
    ".mx-curtain{position:fixed;inset:0;z-index:89;pointer-events:none;background:linear-gradient(120deg,var(--ink),color-mix(in srgb,var(--clay) 55%,var(--ink)));clip-path:inset(0 100% 0 0)}",
    ".mx-w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em}",
    ".mx-w>i{display:inline-block;font-style:inherit;background:var(--mir);-webkit-background-clip:text;background-clip:text;color:transparent}",
    // Mola: cartões levantam ao passar o mouse
    "html[data-motion=b] .card.pad:hover,html[data-motion=b] .kpi:hover{translate:0 -3px;transition:translate .25s cubic-bezier(.34,1.56,.64,1)}",
    "@media (max-width:760px){.mx-pick span{display:none}}"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ---------- seletor A / B / C / desligar ----------
  (function () {
    var box = document.createElement("div"); box.className = "mx-pick"; box.setAttribute("aria-label", "Versão das animações");
    box.innerHTML = "<span>Animação</span>" + ["a", "b", "c"].map(function (k) {
      var n = { a: "A · Seda", b: "B · Mola", c: "C · Cinema" }[k];
      return '<a href="?motion=' + k + '" class="' + (k === V ? "on" : "") + '">' + n + "</a>";
    }).join("") + '<a href="?motion=off" title="Voltar ao CRM sem animações">✕</a>';
    document.body.appendChild(box);
  })();
  if (REDUCE) return;

  // ---------- entrada de elementos ----------
  var visto = new WeakSet();
  function enter(els, extra) {
    els = els.filter(function (el) { return el && !visto.has(el) && el.offsetParent !== null; }).slice(0, 48);
    els.forEach(function (el, i) {
      visto.add(el);
      var from = { opacity: 0, translate: "0 " + P.dy + "px" };
      if (P.scale !== 1) from.scale = P.scale;
      if (P.blur) from.filter = "blur(" + P.blur + "px)";
      var to = { opacity: 1, translate: "0 0" };
      if (P.scale !== 1) to.scale = 1;
      if (P.blur) to.filter = "blur(0)";
      el.animate([from, to], { duration: P.dur, delay: (extra || 0) + i * P.step, easing: P.ease, fill: "backwards" });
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
      var opts = V === "b" ? spring({ stiffness: 90, damping: 12 }) : { duration: P.num / 1000, ease: [0.22, 1, 0.36, 1] };
      tween(0, alvo, opts, function (v) { tn.nodeValue = m[1] + Math.max(0, Math.round(v)) + m[3]; });
    });
  }

  // ---------- Cinema: cortina, título palavra por palavra e subtítulo embaralhado ----------
  var cort = null;
  function cortina() {
    if (!cort) { cort = document.createElement("div"); cort.className = "mx-curtain"; document.body.appendChild(cort); }
    cort.animate([
      { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)", offset: 0.45 },
      { clipPath: "inset(0 0 0 0)", offset: 0.55 }, { clipPath: "inset(0 0 0 100%)" }
    ], { duration: 760, easing: "cubic-bezier(.7,0,.3,1)" });
  }
  function tituloSobe() {
    var h = $("#pageTitle"); if (!h) return; var t = h.textContent;
    h.innerHTML = t.split(/(\s+)/).map(function (w) {
      return /^\s+$/.test(w) ? w : '<span class="mx-w"><i>' + w.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</i></span>";
    }).join("");
    var ws = $$(".mx-w>i", h), fim = 0;
    ws.forEach(function (i, k) {
      var a = i.animate([{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 900, delay: 300 + k * 90, easing: P.ease, fill: "backwards" });
      // no fim, volta ao texto normal (com o gradiente do título)
      a.onfinish = function () { if (++fim === ws.length && h.textContent === t) h.textContent = t; };
    });
  }
  function embaralhar(el) {
    if (!el) return; var alvo = el.textContent, chars = "abcdefghijklmnopqrstuvwxyz·—", t0 = performance.now(), dur = 700;
    (function quadro(now) {
      var p = Math.min(1, (now - t0) / dur), n = Math.floor(alvo.length * p), s = alvo.slice(0, n);
      for (var i = n; i < alvo.length; i++) s += alvo[i] === " " ? " " : chars[(Math.random() * chars.length) | 0];
      el.textContent = s; if (p < 1) requestAnimationFrame(quadro); else el.textContent = alvo;
    })(t0);
  }

  // ---------- troca de tela ----------
  var ent = 0, atual = null;
  function entrouTela(sec) {
    atual = sec; ent = Date.now();
    if (V === "c") { cortina(); setTimeout(function () { tituloSobe(); embaralhar($("#pageSub")); }, 330); }
    var atraso = V === "c" ? 380 : 0;
    setTimeout(function () {
      enter(cards(sec));
      enter($$(LIST, sec), 120);
      contar(sec);
    }, atraso);
    indicador();
  }
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === "attributes" && m.attributeName === "hidden" && !m.target.hidden && /^view-/.test(m.target.id)) entrouTela(m.target);
    });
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
    var app = $("#app"); if (app && !app.hidden) {
      var s = $$("section.wrap[id^='view-']").filter(function (x) { return !x.hidden; })[0];
      if (s) { setTimeout(function () { entrouTela(s); }, 50); obs.disconnect(); }
    }
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden"] });

  // ---------- pílula do menu que desliza até a tela escolhida ----------
  var ind = null, indX = null, indW = null;
  function indicador() {
    var nav = $("#nav"), b = $("#nav button.on"); if (!nav || !b) return;
    if (!ind) { ind = document.createElement("span"); ind.className = "mx-ind"; nav.insertBefore(ind, nav.firstChild); }
    var x = b.offsetLeft, w = b.offsetWidth, y = b.offsetTop;
    ind.style.top = y + "px"; ind.style.height = b.offsetHeight + "px";
    if (indX == null) { indX = x; indW = w; ind.style.translate = x + "px 0"; ind.style.width = w + "px"; ind.style.opacity = 1; return; }
    var x0 = indX, w0 = indW; indX = x; indW = w;
    tween(0, 1, spring(P.nav), function (p) { ind.style.translate = (x0 + (x - x0) * p) + "px 0"; ind.style.width = (w0 + (w - w0) * p) + "px"; });
  }
  window.addEventListener("resize", function () { indX = null; indicador(); });

  // ---------- botões afundam no toque ----------
  var PRESS = ".btn,.iconbtn,.nav button,.wa-msg,.seg button,.avatar,.mx-pick a";
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest(PRESS); if (!b) return;
    tween(1, P.press, { duration: 0.12 }, function (v) { b.style.scale = v; });
    var solta = function () {
      document.removeEventListener("pointerup", solta); document.removeEventListener("pointercancel", solta);
      tween(parseFloat(b.style.scale) || P.press, 1, spring(P.pressSpring), function (v) { b.style.scale = v; });
    };
    document.addEventListener("pointerup", solta); document.addEventListener("pointercancel", solta);
  }, true);

  // ---------- ficha do casal (painel lateral) ----------
  var dr = $("#drawer");
  if (dr) {
    var aberto = dr.classList.contains("on");
    var pos = aberto ? 0 : 100;
    var anim = null;
    var mover = function (para) {
      if (anim) anim.stop();
      var de = pos;
      if (V === "c") { // Cinema: abre como uma cortina, de dentro para fora
        dr.style.translate = "0 0";
        anim = tween(de, para, { duration: 0.7, ease: [0.16, 1, 0.3, 1] }, function (v) { pos = v; dr.style.clipPath = "inset(0 0 0 " + v + "%)"; });
        return;
      }
      anim = tween(de, para, spring(P.panel), function (v) { pos = v; dr.style.translate = v + "% 0"; });
    };
    dr.style.translate = V === "c" ? "0 0" : pos + "% 0";
    if (V === "c") dr.style.clipPath = "inset(0 0 0 " + pos + "%)";
    new MutationObserver(function () {
      var on = dr.classList.contains("on"); if (on === aberto) return; aberto = on;
      mover(on ? 0 : 100);
      if (on) setTimeout(function () { $$(".ti,.mini-row,.block-t", dr).forEach(function (el) { visto.delete(el); }); enter($$(".dr-head,.ti,.mini-row,.block-t", dr), 80); }, 30);
    }).observe(dr, { attributes: true, attributeFilter: ["class"] });
  }

  // ---------- janelas de formulário ----------
  var ov = $("#formOv");
  if (ov) new MutationObserver(function () {
    if (!ov.classList.contains("on")) return; var box = $(".mbox", ov);
    ov.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
    if (V === "c") {
      box.animate([{ clipPath: "inset(50% 0 50% 0 round 18px)" }, { clipPath: "inset(0 0 0 0 round 18px)" }], { duration: 650, easing: P.ease });
      enter($$(".m-h,.fld,label,input,select,textarea", box).slice(0, 20), 200);
    } else {
      tween(P.modalFrom, 1, spring(P.panel), function (v) { box.style.scale = v; });
      box.animate([{ opacity: 0, translate: "0 " + (V === "b" ? 30 : 12) + "px" }, { opacity: 1, translate: "0 0" }], { duration: 320, easing: P.ease });
    }
  }).observe(ov, { attributes: true, attributeFilter: ["class"] });

  // ---------- menus (Novo e avatar) ----------
  $$(".menu").forEach(function (mn) {
    new MutationObserver(function () {
      if (!mn.classList.contains("on")) return;
      mn.animate([{ opacity: 0, scale: V === "b" ? 0.85 : 0.96, translate: "0 -6px" }, { opacity: 1, scale: 1, translate: "0 0" }],
        { duration: V === "b" ? 420 : 260, easing: P.ease });
      enter($$("button,a", mn), 40);
      $$("button,a", mn).forEach(function (x) { visto.delete(x); });
    }).observe(mn, { attributes: true, attributeFilter: ["class"] });
  });

  // ---------- aviso (toast) ----------
  var ts = $("#toast");
  if (ts) new MutationObserver(function () {
    if (!/\bshow\b/.test(ts.className)) return;
    if (V === "b") ts.animate([{ scale: 0.6 }, { scale: 1.08 }, { scale: 1 }], { duration: 480, easing: "cubic-bezier(.34,1.56,.64,1)" });
    else if (V === "c") ts.animate([{ letterSpacing: ".3em", opacity: 0 }, { letterSpacing: "0", opacity: 1 }], { duration: 600, easing: P.ease });
  }).observe(ts, { attributes: true, attributeFilter: ["class"] });

  // ---------- "feito" / "pular" nos lembretes: a linha sai antes de sumir ----------
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("#annivs [data-marco][data-v]"); if (!b || !b.dataset.v) return;
    var row = b.closest(".evrow"); if (!row) return;
    var clone = row.cloneNode(true), r = row.getBoundingClientRect();
    clone.style.cssText = "position:fixed;left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;margin:0;z-index:50;pointer-events:none;background:var(--solid);border-radius:12px";
    document.body.appendChild(clone);
    var fim = V === "b" ? [{ opacity: 1, scale: 1 }, { opacity: 1, scale: 1.04, offset: 0.3 }, { opacity: 0, scale: 0.6, translate: "0 10px" }]
      : V === "c" ? [{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(12px)", translate: "40px 0" }]
      : [{ opacity: 1 }, { opacity: 0, translate: "24px 0" }];
    clone.animate(fim, { duration: V === "c" ? 600 : 420, easing: P.ease, fill: "forwards" }).onfinish = function () { clone.remove(); };
  }, true);
})();
