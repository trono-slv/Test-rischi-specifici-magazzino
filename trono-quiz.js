/* =========================================================
   Motore quiz "Trono Formazione"
   © Dott. Salvatore Trono — Tutti i diritti riservati.
   Riproduzione vietata (Legge 22 aprile 1941, n. 633).

   Uso: definire prima window.QUIZ = { ...configurazione..., domande: [...] }
   Ogni domanda: { d: "testo", r: ["risposta GIUSTA", "errata", ...], s: "spiegazione", rif: "Art. ..." }
   La risposta giusta va SEMPRE scritta per prima: l'ordine viene mescolato a ogni prova.
   ========================================================= */
(function () {
  "use strict";

  var C = window.QUIZ;
  if (!C || !C.domande || !C.domande.length) return;
  var AUTORE = C.autore || "Dott. Salvatore Trono";

  var LIV = C.livelli || null; /* es. { base: {n:10, etichetta:"Base"}, ... } */
  if (LIV) C.numeroDomande = Object.keys(LIV).reduce(function (t, k) { return t + LIV[k].n; }, 0);
  var N = Math.min(C.numeroDomande || 15, C.domande.length);
  var G = C.gara || null; /* modalità gara: nome, punti, classifica del giorno */
  var LB_KEY = G ? (G.chiave || "trono-classifica:" + location.pathname) : null;
  function oggi() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function leggiLB() { try { return JSON.parse(localStorage.getItem(LB_KEY)) || []; } catch (e) { return []; } }
  function scriviLB(a) { try { localStorage.setItem(LB_KEY, JSON.stringify(a.slice(-500))); return true; } catch (e) { return false; } }
  function classificaOggi() { return leggiLB().filter(function (e) { return e.g === oggi(); }).sort(function (a, b) { return b.p - a.p || a.t - b.t; }).slice(0, 10); }
  function disegnaLB(box, mio) {
    box.innerHTML = "";
    var lista = classificaOggi();
    if (!lista.length) { box.appendChild(el("p", "tq-sub", "Nessun risultato oggi: sii il primo!")); return; }
    var ol = el("ol", "tq-lb");
    var med = ["🥇", "🥈", "🥉"];
    lista.forEach(function (e, k) {
      var li = el("li", mio && e.id === mio ? "me" : "");
      li.appendChild(el("span", "pos", med[k] || String(k + 1)));
      var n = el("span", "nm"); n.appendChild(el("b", "", e.n + (mio && e.id === mio ? " (tu)" : ""))); n.appendChild(el("small", "", e.c + "/" + e.tot + " corrette · " + mmss(e.t)));
      li.appendChild(n); li.appendChild(el("span", "pt", e.p + " pt"));
      ol.appendChild(li);
    });
    box.appendChild(ol);
  }
  var MINUTI = C.minuti || 30;
  var SOGLIA = C.soglia || 60;
  var LETTERE = ["A", "B", "C", "D", "E", "F"];

  var AVVISO =
    "Questo test, con tutte le sue domande, risposte, spiegazioni, testi e grafica, è un'opera dell'ingegno " +
    "di proprietà esclusiva di " + AUTORE + ", tutelata dalla Legge 22 aprile 1941, n. 633 " +
    "(Legge sul diritto d'autore). È vietato utilizzarlo, riprodurlo anche in parte, copiarlo, " +
    "distribuirlo, diffonderlo o pubblicarlo con qualsiasi mezzo, senza l'espressa autorizzazione scritta " +
    "dell'autore. È consentito solo l'uso personale da parte dei corsisti a cui è stato fornito il link. " +
    "Le violazioni sono perseguibili civilmente e penalmente (artt. 171 e seguenti L. 633/1941).";

  var $ = function (s) { return document.querySelector(s); };
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function mescola(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }

  /* ---------- Costruzione pagina ---------- */
  document.body.setAttribute("data-area", C.area || "sicurezza");
  document.title = C.titolo + " | " + AUTORE;
  var anno = new Date().getFullYear();

  document.body.innerHTML =
    '<header class="tq-top"><div class="tq-top-in">' +
      '<div class="tq-logo" aria-hidden="true">ST</div>' +
      '<div class="tq-author"><b>' + AUTORE + '</b><span></span></div>' +
      '<div class="tq-area"></div>' +
      '<button class="tq-home hidden" id="bTopHome" type="button">🏠 Home</button>' +
    '</div></header>' +
    '<main class="tq-main">' +

      /* Avvio */
      '<section id="sStart"><div class="tq-card">' +
        '<h1></h1><p class="tq-sub"></p>' +
        '<div class="tq-chips">' +
          '<div class="tq-chip"><b id="cN"></b><span>domande</span></div>' +
          '<div class="tq-chip"><b id="cT"></b><span>minuti</span></div>' +
          '<div class="tq-chip"><b id="cS"></b><span>soglia</span></div>' +
        '</div>' +
        '<ul class="tq-how">' +
          '<li>Le domande sono estratte a caso: ogni prova è diversa.</li>' +
          '<li>Tocca la risposta: vedi subito se è giusta e dopo un secondo passi alla domanda successiva.</li>' +
          '<li>Alla fine trovi il punteggio e il riepilogo degli errori con le spiegazioni.</li>' +
        '</ul>' +
        (C.argomenti ? '<div class="tq-arg"><p class="tq-links-tit">🎯 Su cosa vuoi esercitarti?</p><div class="tq-arg-list" id="argList"></div></div>' : '') +
        '<div class="tq-links" id="links"></div>' +
        '<div class="tq-legal" role="note"><strong>⚖️ Avviso legale — Riproduzione vietata</strong><p id="legal"></p></div>' +
        '<div class="tq-note" id="note"></div>' +
        (G ? '<label class="tq-name"><span>👤 Il tuo nome (comparirà in classifica)</span><input type="text" id="pName" maxlength="24" autocomplete="off" placeholder="Nome e cognome"></label>' : '') +
        '<label class="tq-accept"><input type="checkbox" id="accept"> <span>Ho letto l\'avviso legale e mi impegno a usare il test solo per la mia formazione personale.</span></label>' +
        '<button class="tq-btn" id="bStart" disabled>Inizia il test</button>' +
        '<a class="tq-btn ghost tq-mt hidden" id="bTeoria">📖 Studia la teoria</a>' +
      '</div></section>' +

      /* Quiz */
      '<section id="sQuiz" class="hidden"><div class="tq-card">' +
        '<div class="tq-bar-top"><div class="tq-count">Domanda <span id="qi"></span> <small>di ' + N + '</small> <span class="tq-lv hidden" id="qLv"></span></div>' +
        '<div class="tq-timer" id="timer" aria-live="off"></div></div>' +
        '<div class="tq-progress"><i id="prog"></i></div>' +
        '<p class="tq-q" id="qText"></p>' +
        '<div class="tq-opts" id="opts"></div>' +
        '<div id="fb" class="tq-fb tq-fb-mini hidden" aria-live="polite"></div>' +
      '</div></section>' +

      /* Risultati */
      '<section id="sRes" class="hidden">' +
        '<div class="tq-card">' +
          '<div class="tq-res-head"><div class="tq-ring" id="ring"><span id="pct"></span></div>' +
          '<div class="tq-res-txt"><span class="tq-badge" id="badge"></span><h2 id="resTitle"></h2><p class="tq-sub" id="resMsg" style="margin:0"></p></div></div>' +
          '<div class="tq-stats">' +
            '<div class="tq-stat"><b id="stOk"></b><span>corrette</span></div>' +
            '<div class="tq-stat"><b id="stKo"></b><span>sbagliate o vuote</span></div>' +
            '<div class="tq-stat"><b id="stTime"></b><span>tempo usato</span></div>' +
          '</div>' +
          (LIV ? '<div class="tq-lvstats" id="lvStats"></div>' : '') +
          '<div class="tq-btns"><button class="tq-btn" id="bAgain">Nuovo test</button><button class="tq-btn ghost" id="bHome">Torna all\'inizio</button></div>' +
        '</div>' +
        (G ? '<div class="tq-card"><h2>🏆 Classifica di oggi</h2><p class="tq-sub" id="lbNote"></p><div id="lb"></div></div>' : '') +
        '<div class="tq-card"><h2>Riepilogo delle risposte</h2>' +
          '<div class="tq-filter"><button id="fKo" class="on">Solo errori</button><button id="fAll">Tutte</button></div>' +
          '<ul class="tq-review" id="review"></ul></div>' +
      '</section>' +
    '</main>' +
    '<footer class="tq-foot">© ' + anno + ' <b>' + AUTORE + '</b> — Tutti i diritti riservati.<br>' +
    'Riproduzione, diffusione e uso vietati senza autorizzazione scritta dell\'autore (L. 633/1941).</footer>' +
    '<div class="tq-modal hidden" id="modal" role="dialog" aria-modal="true"><div class="tq-modal-box">' +
      '<h2>Interrompere il test?</h2><p class="tq-sub">Le risposte date finora andranno perse.</p>' +
      '<div class="tq-btns"><button class="tq-btn ghost" id="mNo">Continua il test</button><button class="tq-btn" id="mYes">Sì, torna alla Home</button></div>' +
    '</div></div>';

  $(".tq-author span").textContent = C.qualifica || "Formatore";
  $(".tq-area").textContent = C.etichettaArea || "";
  $("#sStart h1").textContent = C.titolo;
  $("#sStart .tq-sub").textContent = C.sottotitolo || "";
  $("#cN").textContent = N;
  $("#cT").textContent = MINUTI;
  $("#cS").textContent = SOGLIA + "%";
  $("#legal").textContent = AVVISO;
  if (C.nota) $("#note").textContent = C.nota; else $("#note").remove();
  var ARG = "";
  if (C.argomenti) {
    var al = $("#argList");
    [{ id: "", etichetta: C.etichettaTutti || "Tutti gli argomenti" }].concat(C.argomenti).forEach(function (a) {
      var b = el("button", "tq-arg-b" + (a.id === "" ? " on" : ""), a.etichetta);
      b.type = "button"; b.setAttribute("aria-pressed", a.id === "" ? "true" : "false");
      b.addEventListener("click", function () {
        ARG = a.id;
        al.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("on"); b.setAttribute("aria-pressed", "true");
      });
      al.appendChild(b);
    });
  }
  if (C.teoria) { var bt = $("#bTeoria"); bt.href = C.teoria; bt.classList.remove("hidden"); }
  if (C.collegamenti && C.collegamenti.length) {
    var lk = $("#links");
    lk.appendChild(el("p", "tq-links-tit", "💡 Prima di iniziare ti consiglio di consultare:"));
    C.collegamenti.forEach(function (c) {
      var a = el("a", "tq-link"); a.href = c.url;
      a.appendChild(el("span", "tq-link-ico", c.icona || "🔗"));
      var t = el("span", ""); t.appendChild(el("b", "", c.titolo)); t.appendChild(el("small", "", c.testo || ""));
      a.appendChild(t); lk.appendChild(a);
    });
  } else $("#links").remove();
  var ATTESA = C.attesa || 1000; /* ms prima di passare alla domanda successiva */
  var passo = null;

  if (C.soloClassifica && G) {
    $("#sStart .tq-card").innerHTML = '<h1>🏆 Classifica di oggi</h1><p class="tq-sub">' + C.titolo + ' · migliori 10 risultati di oggi su questo dispositivo</p><div id="lbSolo"></div><a class="tq-btn tq-mt" href="index.html">✍️ Vai al test</a>';
    disegnaLB($("#lbSolo"), null);
    setInterval(function () { disegnaLB($("#lbSolo"), null); }, 10000);
    return;
  }

  /* ---------- Stato ---------- */
  var domande = [], i = 0, risposte = [], fine = 0, tick = null, attivo = false, inizio = 0, scaduto = false;

  function abilita() {
    var okNome = !G || $("#pName").value.trim().length >= 2;
    $("#bStart").disabled = !($("#accept").checked && okNome);
  }
  $("#accept").addEventListener("change", abilita);
  if (G) $("#pName").addEventListener("input", abilita);
  $("#bStart").addEventListener("click", avvia);
  $("#bTopHome").addEventListener("click", function () {
    if (attivo) $("#modal").classList.remove("hidden"); else vaiHome();
  });
  $("#mNo").addEventListener("click", function () { $("#modal").classList.add("hidden"); });
  $("#mYes").addEventListener("click", function () { $("#modal").classList.add("hidden"); vaiHome(); });
  function vaiHome() {
    attivo = false; clearInterval(tick); clearTimeout(passo); mostra("sStart");
  }
  $("#bAgain").addEventListener("click", avvia);
  $("#bHome").addEventListener("click", vaiHome);
  $("#fKo").addEventListener("click", function () { filtro(true); });
  $("#fAll").addEventListener("click", function () { filtro(false); });

  window.addEventListener("beforeunload", function (e) {
    if (attivo) { e.preventDefault(); e.returnValue = ""; }
  });

  document.addEventListener("keydown", function (e) {
    if (!attivo) return;
    var k = e.key.toUpperCase();
    var idx = LETTERE.indexOf(k);
    if (idx < 0 && k >= "1" && k <= "6") idx = +k - 1;
    var bottoni = document.querySelectorAll("#opts .tq-opt");
    if (idx >= 0 && idx < bottoni.length && !bottoni[idx].disabled) bottoni[idx].click();
  });

  function mostra(id) {
    ["sStart", "sQuiz", "sRes"].forEach(function (s) { $("#" + s).classList.toggle("hidden", s !== id); });
    $("#bTopHome").classList.toggle("hidden", id === "sStart");
    window.scrollTo(0, 0);
  }

  function avvia() {
    var scelte, pool = C.domande;
    if (C.argomenti && ARG) pool = C.domande.filter(function (q) { return q.a === ARG; });
    if (LIV) {
      scelte = [];
      Object.keys(LIV).forEach(function (k) {
        scelte = scelte.concat(mescola(pool.filter(function (q) { return q.l === k; })).slice(0, LIV[k].n));
      });
    } else scelte = mescola(pool).slice(0, N);
    /* posizione della risposta giusta distribuita in modo uniforme: A, B, C e D circa il 25% ciascuna */
    var posti = mescola(scelte.map(function (q, n) { return n % 4; }));
    domande = scelte.map(function (q, n) {
      var giusta = { t: q.r[0], giusta: true };
      var errate = mescola(q.r.slice(1).map(function (t) { return { t: t, giusta: false }; }));
      var opz;
      if (q.r.length === 4) { opz = errate.slice(); opz.splice(posti[n], 0, giusta); }
      else opz = mescola([giusta].concat(errate));
      return { d: q.d, s: q.s, rif: q.rif, l: q.l, opz: opz };
    });
    if (G && $("#pName").value.trim().length < 2) { mostra("sStart"); $("#pName").focus(); return; }
    i = 0; risposte = []; scaduto = false; attivo = true;
    inizio = Date.now(); fine = inizio + MINUTI * 60000;
    clearInterval(tick); clearTimeout(passo); tick = setInterval(aggiornaTimer, 500); aggiornaTimer();
    mostra("sQuiz"); disegna();
  }

  function aggiornaTimer() {
    var resto = (fine - Date.now()) / 1000;
    var t = $("#timer");
    t.textContent = "⏱ " + mmss(resto);
    t.classList.toggle("low", resto <= 60);
    if (resto <= 0) { scaduto = true; termina(); }
  }

  function disegna() {
    var q = domande[i];
    $("#qi").textContent = i + 1;
    $("#prog").style.width = (i / N * 100) + "%";
    $("#qText").textContent = q.d;
    if (LIV && q.l && LIV[q.l]) { var lv = $("#qLv"); lv.textContent = LIV[q.l].etichetta; lv.className = "tq-lv lv-" + q.l; }
    var box = $("#opts"); box.innerHTML = "";
    q.opz.forEach(function (o, k) {
      var b = el("button", "tq-opt");
      b.type = "button";
      b.appendChild(el("span", "k", LETTERE[k]));
      b.appendChild(el("span", "", o.t));
      b.addEventListener("click", function () { b.blur(); scegli(k); });
      box.appendChild(b);
    });
    $("#fb").className = "tq-fb tq-fb-mini hidden";
  }

  function scegli(k) {
    var q = domande[i];
    if (risposte[i] != null) return;
    risposte[i] = k;
    var bottoni = document.querySelectorAll("#opts .tq-opt");
    var giusta = q.opz.findIndex(function (o) { return o.giusta; });
    bottoni.forEach(function (b, n) {
      b.disabled = true;
      if (n === giusta) b.classList.add("ok");
      else if (n === k) b.classList.add("ko");
    });
    var ok = k === giusta;
    var fb = $("#fb");
    fb.className = "tq-fb tq-fb-mini " + (ok ? "ok" : "ko");
    fb.textContent = ok ? "✓ Corretta" : "✗ Errata — la giusta è la " + LETTERE[giusta];
    $("#prog").style.width = ((i + 1) / N * 100) + "%";
    passo = setTimeout(avanti, ATTESA);
  }

  function avanti() {
    if (!attivo || risposte[i] == null) return;
    if (i < N - 1) { i++; disegna(); window.scrollTo(0, 0); } else termina();
  }

  function termina() {
    if (!attivo) return;
    attivo = false; clearInterval(tick); clearTimeout(passo);
    var usato = Math.min((Date.now() - inizio) / 1000, MINUTI * 60);
    var giuste = 0;
    var lista = $("#review"); lista.innerHTML = "";
    domande.forEach(function (q, n) {
      var g = q.opz.findIndex(function (o) { return o.giusta; });
      var r = risposte[n];
      var ok = r === g;
      if (ok) giuste++;
      var li = el("li", ok ? "ok" : "ko");
      li.appendChild(el("div", "q", (n + 1) + ". " + (LIV && q.l ? "[" + LIV[q.l].etichetta + "] " : "") + q.d));
      if (!ok) li.appendChild(el("div", "a ko", "La tua risposta: " + (r == null ? "nessuna (tempo scaduto)" : q.opz[r].t)));
      li.appendChild(el("div", "a ok", (ok ? "✓ " : "Risposta giusta: ") + q.opz[g].t));
      if (q.s) li.appendChild(el("div", "s", q.s));
      lista.appendChild(li);
    });
    var pct = Math.round(giuste / N * 100);
    var promosso = pct >= SOGLIA;
    var ring = $("#ring");
    ring.style.setProperty("--p", pct);
    ring.style.setProperty("--ring", promosso ? "var(--ok)" : "var(--ko)");
    $("#pct").textContent = pct + "%";
    var bd = $("#badge"); bd.className = "tq-badge " + (promosso ? "ok" : "ko");
    bd.textContent = promosso ? "SUPERATO" : "NON SUPERATO";
    $("#resTitle").textContent = scaduto ? "Tempo scaduto" : "Test completato";
    $("#resMsg").textContent = promosso
      ? "Ottimo lavoro! Hai raggiunto la soglia del " + SOGLIA + "%. Ripassa comunque gli errori qui sotto."
      : "Non hai raggiunto la soglia del " + SOGLIA + "%. Rileggi le spiegazioni degli errori e riprova.";
    $("#stOk").textContent = giuste;
    $("#stKo").textContent = N - giuste;
    $("#stTime").textContent = mmss(usato);
    if (G) {
      var mult = usato < (G.bonus1 || 900) ? 1.5 : usato < (G.bonus2 || 1800) ? 1.2 : 1;
      var punti = Math.round(giuste * 10 * mult);
      var id = Date.now() + "-" + Math.random().toString(36).slice(2, 7);
      var lb = leggiLB();
      lb.push({ id: id, n: $("#pName").value.trim().slice(0, 24), p: punti, c: giuste, tot: N, t: Math.round(usato), g: oggi() });
      var salvato = scriviLB(lb);
      $("#stTime").textContent = mmss(usato);
      $("#resMsg").textContent += " Punteggio: " + punti + " punti" + (mult > 1 ? " (bonus velocità ×" + mult + ")." : ".");
      $("#lbNote").textContent = salvato ? "Classifica salvata su questo dispositivo." : "Non è stato possibile salvare il risultato in questo browser.";
      disegnaLB($("#lb"), id);
    }
    if (LIV) {
      var box = $("#lvStats"); box.innerHTML = "";
      Object.keys(LIV).forEach(function (k) {
        var tot = 0, ok = 0;
        domande.forEach(function (q, n) { if (q.l === k) { tot++; if (risposte[n] === q.opz.findIndex(function (o) { return o.giusta; })) ok++; } });
        var c = el("div", "tq-stat lv-" + k); c.appendChild(el("b", "", ok + "/" + tot)); c.appendChild(el("span", "", "livello " + LIV[k].etichetta.toLowerCase()));
        box.appendChild(c);
      });
    }
    filtro(giuste < N);
    mostra("sRes");
  }

  function filtro(soloErrori) {
    $("#fKo").classList.toggle("on", soloErrori);
    $("#fAll").classList.toggle("on", !soloErrori);
    document.querySelectorAll("#review li").forEach(function (li) {
      li.classList.toggle("hidden", soloErrori && li.classList.contains("ok"));
    });
  }
})();
