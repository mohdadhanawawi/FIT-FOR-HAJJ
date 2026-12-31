/* FIT FOR HAJJ — app jemaah (Utama · Ujian · Senaman · Diari) */
(function () {
  const { TESTS, EXS, KOMP } = FFH_DATA;
  const { $, esc, fmt, today, iso, mondayOf, icon } = UI;
  const app = $("#app");

  let me = API.getUser();
  if (!API.getToken() || !me) { location.replace("index.html"); return; }

  Store.init(me.userId);

  const st = {
    view: "home", id: null, fase: "PRE", diariTab: "ujian", weekOffset: 0,
    pendingDel: null, editing: null, loaded: Store.hasCache(), loadErr: null, logoutArm: false
  };

  /* ---------- router (hash) ---------- */
  function parseHash() {
    const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const v = p[0] || "home";
    if (v === "ujian") return p[1] && TESTS.some(t => t.id === p[1]) ? ["ujianDetail", p[1]] : ["ujian", null];
    if (v === "senaman") return p[1] && EXS.some(t => t.id === p[1]) ? ["senamanDetail", p[1]] : ["senaman", null];
    if (v === "diari") return ["diari", null];
    if (v === "kajian") return ["kajian", null];
    return ["home", null];
  }
  function onRoute() {
    const [v, id] = parseHash();
    const changed = v !== st.view || id !== st.id;
    st.view = v; st.id = id; st.pendingDel = null;
    if (changed) st.editing = null;
    if (v === "kajian" && !st.kj && !st.kjLoading) loadKajian();
    render();
    if (changed) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", onRoute);

  /* ---------- helpers ---------- */
  const recs = () => Store.list();
  const pendTag = r => r.pending ? `<span class="tag wait" title="Belum dihantar ke pelayan">Belum sync</span>` : "";

  function fieldInput(f, prefix, value) {
    const id = `${prefix}-${f.key}`;
    if (f.type === "text") return `<div class="field"><label for="${id}">${esc(f.label)}</label><input type="text" id="${id}" maxlength="${f.max || 80}" value="${esc(value ?? "")}"></div>`;
    if (f.type === "rpe") {
      const cur = Number(value) || 0;
      return `<div class="field"><span class="lbl" id="${id}-l">${esc(f.label)}</span>
        <div class="rpe" role="group" aria-labelledby="${id}-l">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button type="button" data-act="rpe" data-for="${id}" data-v="${n}" aria-pressed="${n === cur}">${n}</button>`).join("")}</div>
        <input type="hidden" id="${id}" value="${cur || ""}">
        <span class="hint rpe-scale"><span>1 = sangat ringan</span><span>10 = sangat penat</span></span></div>`;
    }
    if (f.talk) return `<div class="field"><label for="${id}">${esc(f.label)}</label>
      <div class="ttrow"><div class="unitwrap"><input type="number" inputmode="numeric" step="1" min="0" max="${f.max || ""}" id="${id}" value="${esc(value ?? "")}" placeholder="0"><span class="u">${esc(f.unit)}</span></div>
        <button type="button" class="btn navy sm" data-act="talk" data-for="${id}" id="${id}-go">Mula talk test</button></div>
      <div class="tt" id="${id}-tt" hidden aria-live="polite">
        <div class="tt-cue" id="${id}-cue">1001</div>
        <div class="tt-n">Kira dengan kuat ikut bunyi tik · skor <b id="${id}-n">0</b></div>
        <button type="button" class="btn danger block" data-act="talkstop" data-for="${id}">Berhenti (perlu tarik nafas)</button>
      </div></div>`;
    return `<div class="field"><label for="${id}">${esc(f.label)}</label><div class="unitwrap"><input type="number" inputmode="decimal" step="${f.step || "1"}" min="0" max="${f.max || ""}" id="${id}" value="${esc(value ?? "")}" placeholder="0"><span class="u">${esc(f.unit)}</span></div></div>`;
  }
  function fieldsGrid(fields, prefix, vals) {
    return `<div class="row2">${fields.map(f => `<div style="${fields.length === 1 || f.optional || f.type === "text" || f.type === "rpe" || f.talk ? "grid-column:1/-1" : ""}">${fieldInput(f, prefix, vals ? vals[f.key] : "")}</div>`).join("")}</div>`;
  }
  function readFields(fields, prefix) {
    const v = {}; let err = null;
    fields.forEach(f => {
      if (err) return;
      const el = $(`#${prefix}-${f.key}`); const raw = el.value.trim();
      if (raw === "") { if (!f.optional) err = { msg: f.type === "rpe" ? "Sila pilih RPE (1–10): tahap kepenatan otot anda." : `Sila isi ${f.label}.`, el: f.type === "rpe" ? document.querySelector(`[data-for="${prefix}-${f.key}"]`) : el }; return; }
      if (f.type === "text") { v[f.key] = raw; return; }
      const n = Number(raw.replace(",", "."));
      if (!isFinite(n) || n < 0) { err = { msg: `${f.label.replace(/ \(pilihan\)/, "")} mesti nombor 0 atau lebih.`, el }; return; }
      if (f.max && n > f.max) { err = { msg: `${f.label.replace(/ \(pilihan\)/, "")} terlalu besar (maksimum ${f.max} ${f.unit}).`, el }; return; }
      v[f.key] = n;
    });
    return { v, err };
  }
  function recList(list, fields, isTest, test) {
    const posts = test ? list.filter(r => r.fase === "POST") : [];
    const bestId = posts.length > 1 ? (UI.bestPost(posts, test) || {}).recordId : null;
    if (!list.length) return `<div class="empty">Belum ada rekod. Isi borang di atas untuk mula.</div>`;
    return `<div class="list">${list.map(r => `<div class="rec">
      <span class="d">${fmt(r.date)} ${isTest ? `<span class="tag ${r.fase === "POST" ? "post" : ""}">${esc(r.fase)}</span>` : ""}${r.recordId === bestId ? `<span class="tag best">Terbaik</span>` : ""}${pendTag(r)}</span>
      <span class="v">${UI.valuesText(fields, r.values)}${test ? UI.normText(test, r.values, me) : ""}${UI.tambText(r)}${r.nota ? ` · <i>${esc(r.nota)}</i>` : ""}</span>
      <span class="acts">
        <button type="button" data-act="edit" data-rid="${esc(r.recordId)}">Edit</button>
        <button type="button" class="${st.pendingDel === r.recordId ? "confirm" : ""}" data-act="del" data-rid="${esc(r.recordId)}">${st.pendingDel === r.recordId ? "Sahkan padam" : "Padam"}</button>
      </span>
    </div>`).join("")}</div>`;
  }

  // Kotak norma rujukan ikut umur & jantina jemaah
  function normBox(t) {
    const n = FFH_DATA.NORM.normInfo(t.id, me);
    if (!n) return "";
    return `<div class="normbox"><h3>Norma rujukan untuk anda</h3><p class="note" style="margin:0">${esc(n.who.charAt(0).toUpperCase() + n.who.slice(1))}</p>
      ${n.lines.map(l => `<p>${l}</p>`).join("")}<p class="src">Sumber: ${esc(n.src)}. Norma sebagai panduan; fisio akan menilai keputusan anda.</p></div>`;
  }

  // Gambar ilustrasi: img/ujian-<id>.jpg atau img/senaman-<id>.jpg (cuba .png jika .jpg tiada; disembunyi jika tiada langsung)
  function pic(kind, id, alt, cls) {
    const b = cls === "thumb" ? `img/thumb/${kind}-${id}` : `img/${kind}-${id}`;
    return `<figure class="pic ${cls || ""}"><img src="${b}.jpg" alt="${esc(alt)}" loading="lazy" onerror="if(!this.dataset.p){this.dataset.p=1;this.src='${b}.png'}else{this.closest('figure').remove()}"></figure>`;
  }

  // Video YouTube ikut komponen + senarai senaman tambahan aktiviti. Gambar kecil dahulu (jimat data)
  function video(e) {
    const K = KOMP[e.k]; if (!K || !K.video) return "";
    const list = e.tambahan || [];
    return `<div class="sec"><h2>Lakukan senaman tambahan Komponen ${esc(K.name)}</h2>
      ${list.length ? `<p class="note" style="margin:-4px 0 10px">Ikut video di bawah. Tandakan senaman yang anda buat dalam borang log.</p>` : ""}
      <div class="yt" data-act="yt" data-v="${esc(K.video)}" role="button" tabindex="0" aria-label="Main video ${esc(K.vtitle)}">
        <img src="https://i.ytimg.com/vi/${esc(K.video)}/hqdefault.jpg" alt="" loading="lazy">
        <span class="yt-play" aria-hidden="true"><svg width="34" height="34" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>
        <span class="yt-cap">${esc(K.vtitle)}</span>
      </div>
      <a class="yt-link" href="https://youtu.be/${esc(K.video)}" target="_blank" rel="noopener">Buka di YouTube ↗</a>
      ${list.length ? `<h3 class="tlist-h">Senaman ${esc(e.tlabel || "")}</h3><ol class="tlist">${list.map(t => `<li>${esc(t)}</li>`).join("")}</ol>` : ""}</div>`;
  }
  // Senarai tick senaman tambahan + intensiti setiap satu (dibuka bila ditick)
  const tFmt = (fields, vals) => fields.map(f => `${vals[f.key]} ${f.unit}`).join(" × ");
  function tVals(fields, inten) {
    const re = new RegExp("^" + fields.map(f => `(\\d+(?:\\.\\d+)?) ${f.unit}`).join(" × ") + "$");
    const m = String(inten || "").match(re); const v = {};
    fields.forEach((f, i) => v[f.key] = m ? m[i + 1] : f.def);
    return v;
  }
  function tambahanField(e, chosen) {
    const list = e.tambahan || [];
    if (!list.length) return "";
    const fields = e.tfields || [];
    const on = {}; (chosen || []).forEach(c => { const x = UI.tambParse(c); on[x.name] = x.inten; });
    return `<fieldset class="field checks" id="e-tamb"><legend class="lbl">Senaman tambahan ${esc(e.tlabel || "")} <span class="note">(pilihan)</span></legend>
      <p class="note" style="margin:0 0 4px">Tandakan senaman yang dibuat, kemudian isi intensiti.</p>
      ${list.map((t, i) => { const ck = t in on; const v = tVals(fields, on[t]);
        return `<div class="tk${ck ? " on" : ""}"><label><input type="checkbox" value="${esc(t)}" ${ck ? "checked" : ""}> ${esc(t)}</label>
          <div class="ti" ${ck ? "" : "hidden"}>${fields.map(f => `<div class="unitwrap"><input type="number" inputmode="numeric" min="1" max="${f.max}" step="1" data-f="${f.key}" aria-label="${esc(f.label)} ${esc(t)}" value="${esc(v[f.key])}"><span class="u">${esc(f.unit)}</span></div>`).join(fields.length > 1 ? `<span class="tx">×</span>` : "")}</div></div>`; }).join("")}
      <button type="button" class="linkbtn" data-act="tickall" style="justify-self:start">Tandakan semua</button></fieldset>`;
  }
  function readTambahan(e) {
    const fields = e.tfields || []; const out = []; let err = null;
    document.querySelectorAll("#e-tamb .tk").forEach(row => {
      const cb = row.querySelector("input[type=checkbox]");
      if (!cb.checked || err) return;
      if (!fields.length) { out.push(cb.value); return; }
      const v = {};
      for (const f of fields) {
        const el = row.querySelector(`[data-f="${f.key}"]`); const n = Number(el.value);
        if (!el.value.trim() || !Number.isInteger(n) || n < 1 || n > f.max) { err = { msg: `Sila isi ${f.label.toLowerCase()} (1–${f.max}) untuk ${cb.value}.`, el }; return; }
        v[f.key] = n;
      }
      out.push(`${cb.value}: ${tFmt(fields, v)}`);
    });
    return { list: out, err };
  }


  /* ---------- Talk test: metronom 1 kiraan sesaat ---------- */
  const TT = { timer: null, ctx: null, n: 0, id: null };
  function ttBeep() {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!TT.ctx && C) TT.ctx = new C();
      if (TT.ctx) {
        if (TT.ctx.state === "suspended") TT.ctx.resume();
        const t0 = TT.ctx.currentTime, o = TT.ctx.createOscillator(), g = TT.ctx.createGain();
        o.frequency.value = 880; g.gain.setValueAtTime(0.3, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
        o.connect(g); g.connect(TT.ctx.destination); o.start(t0); o.stop(t0 + 0.14);
      }
    } catch (e) { }
    try { navigator.vibrate && navigator.vibrate(40); } catch (e) { }
  }
  function ttTick() {
    TT.n++; ttBeep();
    const cue = $(`#${TT.id}-cue`), n = $(`#${TT.id}-n`);
    if (cue) cue.textContent = String(1000 + TT.n);
    if (n) n.textContent = TT.n;
    if (TT.n >= 200) ttStop(true);
  }
  function ttStart(id) {
    if (TT.id) ttStop(false);
    TT.id = id; TT.n = 0;
    $(`#${id}-tt`).hidden = false; $(`#${id}-go`).hidden = true;
    ttTick(); TT.timer = setInterval(ttTick, 1000);
  }
  function ttStop(save) {
    clearInterval(TT.timer); TT.timer = null;
    const id = TT.id; TT.id = null;
    if (!id || !$(`#${id}`)) return;
    $(`#${id}-tt`).hidden = true; $(`#${id}-go`).hidden = false; $(`#${id}-go`).textContent = "Ulang talk test";
    if (save) { $(`#${id}`).value = TT.n; UI.toast(`Skor talk test: ${TT.n}`); }
  }

  /* ---------- views ---------- */
  function vLoading() {
    if (st.loadErr) return `<section class="screen"><div class="card" style="display:grid;gap:12px;text-align:center">
      <h2 style="font-size:20px">Tidak dapat memuatkan rekod</h2><p class="note" style="margin:0">${esc(st.loadErr)}</p>
      <button class="btn" data-act="retry">Cuba lagi</button></div></section>`;
    return `<section class="screen"><div class="loading"><div class="spinner"></div>Memuatkan rekod anda…<span class="note">Mungkin ambil beberapa saat.</span></div>
      <div class="skel"></div><div class="skel"></div></section>`;
  }

  // Senaman hari ini: semak cepat aktiviti utama yang sudah / belum dilog hari ini
  /* ---------- Tambah ke skrin utama ---------- */
  const A2HS_KEY = "ffh_a2hs_hide";
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; if (st.view === "home") render(); });
  window.addEventListener("appinstalled", () => { installEvt = null; API.LS.set(A2HS_KEY, 1); if (st.view === "home") render(); });
  function a2hsEnv() {
    const ua = navigator.userAgent || "";
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const android = /Android/.test(ua);
    const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
    return { ios, android, standalone, mobile: ios || android };
  }
  function installCard() {
    const env = a2hsEnv();
    if (env.standalone || API.LS.get(A2HS_KEY, 0)) return "";
    if (!env.mobile && !installEvt) return "";
    const shareIco = `<svg class="a2hs-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    let how;
    if (installEvt) how = `<button class="btn" data-act="a2hs-install">Pasang di skrin utama</button>`;
    else if (env.ios) how = `<ol class="a2hs-steps">
        <li>Tekan butang <b>Kongsi</b> ${shareIco} di bawah skrin (Safari) atau di bar alamat (Chrome).</li>
        <li>Skrol ke bawah dan pilih <b>Tambah ke Skrin Utama</b>.</li>
        <li>Tekan <b>Tambah</b> di bucu atas kanan.</li></ol>`;
    else how = `<ol class="a2hs-steps">
        <li>Tekan <b>⋮</b> di bucu atas kanan Chrome.</li>
        <li>Pilih <b>Tambah ke skrin utama</b> atau <b>Pasang aplikasi</b>.</li>
        <li>Tekan <b>Tambah</b> / <b>Pasang</b>.</li></ol>`;
    return `<div class="card a2hs">
      <div class="a2hs-head"><img src="img/icon/icon-192.png" alt="" width="52" height="52"><div>
        <h3>Simpan app di skrin utama</h3>
        <p style="color:var(--muted)">Lepas ini tekan ikon <b>Fit For Hajj</b> sahaja. Tak perlu scan QR atau cari pautan lagi.</p></div></div>
      ${how}
      <button class="linkbtn" data-act="a2hs-hide" style="justify-self:start">Sudah, sembunyikan</button>
    </div>`;
  }

  function todayCard(all) {
    const t = today();
    const main = EXS.filter(e => e.k);
    const done = new Set(all.filter(r => r.type === "ex" && r.date === t).map(r => r.itemId));
    const n = main.filter(e => done.has(e.id)).length;
    const nx = main.find(e => !done.has(e.id));
    return `<div class="card today">
      <div class="formhead"><h2 style="font-size:20px">Senaman hari ini</h2><span class="pill ${n === main.length ? "ok" : n ? "part" : ""}">${n}/${main.length}</span></div>
      <div class="today-list">${main.map(e => `<a class="today-item ${done.has(e.id) ? "on" : ""}" href="#/senaman/${e.id}">
        <span class="tick ${done.has(e.id) ? "on" : ""}" aria-hidden="true">${done.has(e.id) ? "✓" : ""}</span>
        <span><b>${esc(e.name)}</b><br><span class="note">Komponen ${e.k} · ${esc(KOMP[e.k].name)}</span></span></a>`).join("")}</div>
      ${nx ? `<a class="btn block" href="#/senaman/${nx.id}">Mula: ${esc(nx.title)} ›</a>` : `<p class="note" style="margin:0;text-align:center">Tahniah! Semua aktiviti hari ini sudah dilog. 🎉</p>`}
    </div>`;
  }

  function vHome() {
    const all = recs(), exs = all.filter(r => r.type === "ex");
    const wk = mondayOf(new Date()); const wkEnd = new Date(wk); wkEnd.setDate(wk.getDate() + 6);
    const daysThisWeek = UI.activeDays(all, iso(wk), iso(wkEnd));
    return `<section class="screen">
      <div class="greet"><div class="eyebrow">Assalamualaikum</div><h2>${esc(me.nama.split(" ")[0])}, jom bersedia.</h2></div>
      <div class="stats">
        <div class="stat"><b>${UI.testsDone(all)}/6</b><span>Ujian dibuat</span></div>
        <div class="stat"><b>${exs.length}</b><span>Log senaman</span></div>
        <div class="stat"><b>${daysThisWeek}/7</b><span>Hari aktif minggu ini</span></div>
      </div>
      ${todayCard(all)}
      ${installCard()}
      <div class="steps">
        <a class="step" href="#/ujian" style="text-decoration:none;color:inherit"><span class="n">1</span><span><h3>Ujian</h3><p>Buat 6 ujian kecergasan dan rekod skor PRE / POST.</p></span>${icon.chev}</a>
        <a class="step" href="#/senaman" style="text-decoration:none;color:inherit"><span class="n">2</span><span><h3>Senaman</h3><p>Ikut aktiviti setiap komponen dan log senaman harian.</p></span>${icon.chev}</a>
        <a class="step" href="#/diari" style="text-decoration:none;color:inherit"><span class="n">3</span><span><h3>Diari</h3><p>Laporan skor ujian dan rekod senaman mingguan.</p></span>${icon.chev}</a>
      </div>
      <div class="warn"><span aria-hidden="true">⚠</span><span><b>Keselamatan:</b> Hentikan senaman dan dapatkan rawatan jika sakit dada, sesak nafas teruk, pening atau berdebar-debar.</span></div>
    </section>`;
  }

  function vUjianList() {
    const all = recs();
    const tiles = [1, 2, 3, 4].map(k => TESTS.filter(t => t.k === k).map(t => {
      const rs = all.filter(r => r.type === "test" && r.itemId === t.id);
      const pre = rs.some(r => r.fase === "PRE"), post = rs.some(r => r.fase === "POST");
      return `<a class="tile k${k}" href="#/ujian/${t.id}" style="text-decoration:none">
        ${pic("ujian", t.id, "", "thumb")}<span class="k">Komponen ${k}</span><h3>${esc(t.name)}</h3><p>${esc(t.purpose)}</p>
        <span class="meta"><span class="dot ${pre ? "on" : ""}"></span>PRE ${pre ? "✓" : ""}<span class="dot ${post ? "on" : ""}" style="margin-left:10px"></span>POST ${post ? "✓" : ""}</span>
      </a>`;
    }).join("")).join("");
    return `<section class="screen">
      <div><div class="eyebrow">Langkah 1</div><h1 style="font-size:28px">Ujian Kecergasan</h1><p class="lead">Pilih ujian untuk lihat prosedur dan masukkan skor anda.</p></div>
      <div class="grid">${tiles}</div>
    </section>`;
  }

  function vUjianDetail() {
    const t = TESTS.find(x => x.id === st.id);
    const list = recs().filter(r => r.type === "test" && r.itemId === t.id).sort(UI.byDateDesc);
    const ed = st.editing ? list.find(r => r.recordId === st.editing) : null;
    const preRec = list.find(r => r.fase === "PRE");
    const preLocked = !!preRec && !(ed && ed.recordId === preRec.recordId);
    const fase = ed ? ed.fase : (preLocked ? "POST" : st.fase);
    return `<section class="screen">
      <a class="back" href="#/ujian" style="text-decoration:none">${icon.back} Semua ujian</a>
      <div class="dhead k${t.k}"><span class="k">Komponen ${t.k} · ${KOMP[t.k].name}</span><h1>Ujian ${esc(t.name)}</h1><p>${esc(t.purpose)}</p></div>
      <div class="d-cols"><div class="d-left">
      <div class="sec"><h2>Peralatan</h2><div class="chips">${t.equip.map(e => `<span class="chip">${esc(e)}</span>`).join("")}</div></div>
      ${pic("ujian", t.id, "Gambar ujian " + t.name)}
      <div class="sec"><h2>Prosedur ujian</h2><ol class="proc">${t.steps.map(s => `<li><span>${esc(s)}</span></li>`).join("")}</ol></div>
      <div class="warn"><span aria-hidden="true">⚠</span><span><b>Keselamatan:</b> ${esc(t.safety)}</span></div>
      </div><div class="d-right">
      ${normBox(t)}
      <form class="card form ${ed ? "editing" : ""}" id="testForm" novalidate>
        <div class="formhead"><h2>${ed ? "Edit rekod " + fmt(ed.date) : "Masukkan skor ujian anda"}</h2></div>
        <div class="field"><span class="lbl">Fasa</span><div class="seg" id="fase">
          <button type="button" data-f="PRE" aria-pressed="${fase === "PRE"}" ${preLocked ? "disabled" : ""}>PRE · Sebelum</button>
          <button type="button" data-f="POST" aria-pressed="${fase === "POST"}">POST · Selepas</button></div>
          <span class="hint">${preLocked ? `PRE sudah direkod pada <b>${fmt(preRec.date)}</b>. Ujian PRE hanya sekali; untuk membetulkannya, tekan Edit pada rekod PRE. POST boleh diulang dan skor terbaik digunakan dalam Diari.` : "PRE = sebelum mula program senaman (sekali sahaja). POST = selepas program (boleh diulang; skor terbaik digunakan)."}</span></div>
        <div class="field"><label for="t-date">Tarikh</label><input type="date" id="t-date" max="${today()}" value="${ed ? ed.date : today()}"></div>
        ${fieldsGrid(t.fields, "t", ed ? ed.values : null)}
        <div class="field"><label for="t-nota">Catatan</label><textarea id="t-nota" maxlength="500" placeholder="Contoh: rasa penat pada minit ke-4">${esc(ed ? ed.nota : "")}</textarea></div>
        <p class="err" id="t-err" role="alert" hidden></p>
        <div class="btnrow">${ed ? `<button class="btn ghost" type="button" data-act="cancelEdit">Batal</button>` : ""}<button class="btn" type="submit">${ed ? "Simpan perubahan" : "Simpan skor"}</button></div>
      </form>
      <div class="sec"><h2>Rekod anda</h2><div id="recs">${recList(list, t.fields, true, t)}</div></div>
      </div></div>
    </section>`;
  }

  function vSenamanList() {
    const all = recs();
    const tiles = EXS.map(e => {
      const n = all.filter(r => r.type === "ex" && r.itemId === e.id).length;
      return `<a class="tile k${e.k}" href="#/senaman/${e.id}" style="text-decoration:none">
        ${pic("senaman", e.id, "", "thumb")}<span class="k">${e.k ? `Komponen ${e.k}` : "Tambahan"}</span><h3>${esc(e.title)}</h3><p>${esc(e.rx)}</p>
        <span class="meta">${n} log</span></a>`;
    }).join("");
    return `<section class="screen">
      <div><div class="eyebrow">Langkah 2</div><h1 style="font-size:28px">Senaman Harian</h1><p class="lead">Pilih aktiviti, ikut cara melakukan, kemudian log senaman anda.</p></div>
      <div class="grid">${tiles}</div>
    </section>`;
  }

  function vSenamanDetail() {
    const e = EXS.find(x => x.id === st.id);
    const list = recs().filter(r => r.type === "ex" && r.itemId === e.id).sort(UI.byDateDesc);
    const ed = st.editing ? list.find(r => r.recordId === st.editing) : null;
    const defs = {}; e.fields.forEach(f => { if (f.def != null) defs[f.key] = f.def; });
    return `<section class="screen">
      <a class="back" href="#/senaman" style="text-decoration:none">${icon.back} Semua aktiviti</a>
      <div class="dhead k${e.k}"><span class="k">${e.k ? `Komponen ${e.k} · ${KOMP[e.k].name}` : "Tambahan"}</span><h1>${esc(e.title)}</h1>
        <div class="rx"><span aria-hidden="true">🎯</span><span>${esc(e.rx)}</span></div></div>
      <div class="d-cols"><div class="d-left">
      ${pic("senaman", e.id, "Gambar " + e.title)}
      <div class="sec"><h2>Cara bersenam bagi ${esc(e.cara || e.title)}</h2><ol class="proc">${e.steps.map(s => `<li><span>${esc(s)}</span></li>`).join("")}</ol></div>
      ${video(e)}
      </div><div class="d-right">
      <form class="card form ${ed ? "editing" : ""}" id="exForm" novalidate>
        <div class="formhead"><h2>${ed ? "Edit log " + fmt(ed.date) : "Log senaman anda"}</h2></div>
        <div class="field"><label for="e-date">Tarikh</label><input type="date" id="e-date" max="${today()}" value="${ed ? ed.date : today()}"></div>
        ${fieldsGrid(e.fields, "e", ed ? ed.values : defs)}
        ${tambahanField(e, ed ? ed.tambahan : [])}
        <div class="field"><label for="e-nota">Nota</label><textarea id="e-nota" maxlength="500" placeholder="Contoh: lutut kanan rasa ketat">${esc(ed ? ed.nota : "")}</textarea></div>
        <p class="err" id="e-err" role="alert" hidden></p>
        <div class="btnrow">${ed ? `<button class="btn ghost" type="button" data-act="cancelEdit">Batal</button>` : ""}<button class="btn" type="submit">${ed ? "Simpan perubahan" : "Simpan log"}</button></div>
      </form>
      ${ed ? "" : nextBtn(e)}
      <div class="sec"><h2>Log terkini</h2><div id="recs">${recList(list.slice(0, 15), e.fields, false)}</div></div>
      </div></div>
    </section>`;
  }

  const EX_ORDER = ["sitreach", "walking", "armcurl", "sittostand", "crabwalk"];
  function nextBtn(e) {
    const i = EX_ORDER.indexOf(e.id);
    const nx = i >= 0 && i < EX_ORDER.length - 1 ? EXS.find(x => x.id === EX_ORDER[i + 1]) : null;
    return nx ? `<a class="btn navy block nextbtn" href="#/senaman/${nx.id}">Seterusnya: ${esc(nx.title)} ›</a>`
      : `<a class="btn navy block nextbtn" href="#/diari">Selesai · Lihat Diari ›</a>`;
  }


  /* ---------- Kajian & Soal Selidik ---------- */
  const KJ = window.FFH_KAJIAN;
  const kjDraftKey = () => "ffh_pemat_draft_" + me.userId;
  async function loadKajian() {
    st.kjLoading = true; st.kjErr = null; if (st.view === "kajian") render();
    try {
      const d = await API.call("getKajian");
      st.kj = { consent: d.consent, pemat: d.pemat };
      st.kjAns = Object.assign({}, (d.pemat && d.pemat.answers) || {}, API.LS.get(kjDraftKey(), {}) || {});
    } catch (err) {
      if (err.code === "AUTH") { location.replace("index.html?tamat=1"); return; }
      st.kjErr = err.message;
    }
    st.kjLoading = false;
    if (st.view === "kajian") render();
  }
  const fmtDT = s => s ? fmt(String(s).slice(0, 10)) : "—";
  function kjPill(ok, txt) { return `<span class="pill ${ok ? "ok" : ""}">${esc(txt)}</span>`; }

  function kjConsentHTML(c) {
    if (c && c.active) return `<div class="card kj-done">
      <div class="formhead"><h2 style="font-size:22px">Borang Persetujuan</h2>${kjPill(true, "✓ Bersetuju")}</div>
      <p style="margin:0">Anda telah bersetuju menyertai penyelidikan ini pada <b>${fmtDT(c.consentAt)}</b> sebagai <b>${esc(c.namaPeserta)}</b>.</p>
      <div class="btnrow">
        <button class="btn ghost sm" data-act="kjprint">${icon.print} Cetak / simpan salinan</button>
        <button class="btn ghost sm ${st.kjWdArm ? "danger-out" : ""}" data-act="kjwithdraw">${st.kjWdArm ? "Sahkan: tarik diri" : "Tarik diri daripada penyelidikan"}</button>
      </div>
      ${st.kjWdArm ? `<p class="note" style="margin:0">Anda bebas menarik diri pada bila-bila masa tanpa memberi alasan. Ia tidak menjejaskan rawatan anda. Tekan sekali lagi untuk sahkan.</p>` : ""}
    </div>`;
    const ticks = st.kjTicks || [];
    return `<form class="card form" id="kjConsent" novalidate>
      <div class="formhead"><h2 style="font-size:22px">Borang Persetujuan / Keizinan Peserta</h2>${c && c.withdrawnAt ? kjPill(false, "Telah tarik diri") : ""}</div>
      ${c && c.withdrawnAt ? `<p class="info" style="margin:0">Anda telah menarik diri pada <b>${fmtDT(c.withdrawnAt)}</b>. Anda boleh menyertai semula dengan melengkapkan borang ini.</p>` : ""}
      <p class="note" style="margin:0">Sila baca <b>Risalah Maklumat Peserta</b> yang diberikan oleh penyelidik sebelum mengisi borang ini.</p>
      <p style="margin:0;font-weight:800">Dengan menanda di bawah, saya mengesahkan bahawa:</p>
      <div class="field checks kj-st">
        ${KJ.persetujuan.map((t, i) => `<label class="kj-item"><input type="checkbox" data-kjt="${i}" onchange="var e=document.getElementById('kj-err');if(e)e.hidden=true" ${ticks[i] ? "checked" : ""}> <span>${esc(t)}</span></label>`).join("")}
      </div>
      <div class="field"><label for="kj-nama">Nama penuh peserta</label><input type="text" id="kj-nama" value="${esc(st.kjNama ?? me.nama)}" autocomplete="name"></div>
      <p class="err" id="kj-err" role="alert" hidden></p>
      <button class="btn block" type="submit" ${st.kjBusy ? "disabled" : ""}>${st.kjBusy ? "Menghantar…" : "Saya bersetuju menyertai penyelidikan ini"}</button>
    </form>`;
  }

  function kjProgress() { const n = KJ.items.filter(i => st.kjAns[i.n]).length; return `${n}/${KJ.items.length} dijawab`; }
  function kjPematHTML(c, p) {
    if (!c || !c.active) return `<div class="card kj-lock"><h2 style="font-size:22px">Soal Selidik PEMAT-P</h2>
      <p class="note" style="margin:0">Soal selidik dibuka selepas anda melengkapkan Borang Persetujuan di atas.</p></div>`;
    if (p && !st.kjEdit) return `<div class="card kj-done">
      <div class="formhead"><h2 style="font-size:22px">Soal Selidik PEMAT-P</h2>${kjPill(true, "✓ Dihantar")}</div>
      <p class="note" style="margin:0">Terima kasih. Jawapan dihantar pada <b>${fmtDT(p.updatedAt)}</b>.</p>
      <div class="kpis"><div class="stat"><b>${p.uPct ?? "—"}%</b><span>Kebolehfahaman (${p.uPts}/${p.uMax})</span></div>
        <div class="stat"><b>${p.aPct ?? "—"}%</b><span>Kebolehgunaan tindakan (${p.aPts}/${p.aMax})</span></div></div>
      <button class="btn ghost sm" data-act="kjedit" style="justify-self:start">Kemas kini jawapan</button></div>`;
    let lastD = "";
    const groups = KJ.pemat.map(g => {
      const head = g.d !== lastD ? `<h3 class="kj-dom">${g.d === "U" ? "A. Kebolehfahaman" : "B. Kebolehgunaan tindakan"}</h3>` : ""; lastD = g.d;
      return head + `<p class="kj-topik">${esc(g.topik)}</p>` + g.items.map(i => {
        const v = st.kjAns[i.n];
        const btn = (val, lab) => `<button type="button" data-kjn="${i.n}" data-kjv="${val}" aria-pressed="${v === val}">${esc(lab)}</button>`;
        return `<div class="kj-q ${v ? "done" : ""}" id="kjq-${i.n}">
          <p class="kj-n">Item ${i.n}</p>
          <p class="kj-bm">${esc(i.bm)}</p>
          <p class="kj-en" lang="en">${esc(i.en)}</p>
          <div class="kj-opts">${btn("1", "Setuju")}${btn("0", "Tidak setuju")}${i.na ? btn("NA", "Tidak berkenaan: " + i.na) : ""}</div>
        </div>`;
      }).join("");
    }).join("");
    return `<form class="card form" id="kjPemat" novalidate>
      <div class="formhead"><h2 style="font-size:22px">Soal Selidik PEMAT-P</h2><span class="pill part" id="kj-prog">${kjProgress()}</span></div>
      <p class="note" style="margin:0">Bahan yang dinilai: <b>${esc(KJ.bahan)}</b> yang anda ikut semasa bersenam.</p>
      <div class="kj-vids-wrap"><h3>Tontoni semula video senaman Fisioterapi sebelum penilaian anda</h3>
        <div class="kj-vids">${[1, 2, 3, 4].map(k => { const K = KOMP[k]; return `<div class="kj-vid">
          <div class="yt" data-act="yt" data-v="${esc(K.video)}" role="button" tabindex="0" aria-label="Main video ${esc(K.vtitle)}">
            <img src="https://i.ytimg.com/vi/${esc(K.video)}/hqdefault.jpg" alt="" loading="lazy">
            <span class="yt-play" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span></div>
          <p><b>Komponen ${k}</b> · ${esc(K.name)}</p>
          <a class="yt-link" href="https://youtu.be/${esc(K.video)}" target="_blank" rel="noopener">Buka di YouTube ↗</a></div>`; }).join("")}</div></div>
      <div class="info" style="display:grid;gap:6px;font-size:15px">
        <span>• Pilih <b>Setuju</b> jika ciri itu ada hampir sepanjang masa (80–100%). Jika boleh dibuat lebih baik, pilih <b>Tidak setuju</b>.</span>
        <span>• Nilai berdasarkan bahan sahaja. Jawab setiap item secara berasingan.</span>
        <span>• Pilih <b>Tidak berkenaan</b> hanya jika pilihan itu ada.</span></div>
      ${groups}
      <p class="err" id="kjp-err" role="alert" hidden></p>
      <div class="btnrow">${p ? `<button class="btn ghost" type="button" data-act="kjcancel">Batal</button>` : ""}<button class="btn" type="submit" ${st.kjBusy ? "disabled" : ""}>${st.kjBusy ? "Menghantar…" : "Hantar jawapan"}</button></div>
      <p class="note" style="margin:0;font-size:13px">${esc(KJ.rujukan)} ${esc(KJ.notaTerjemahan)}</p>
    </form>`;
  }

  function kjPrintHTML(c) {
    if (!c || !c.active) return "";
    return `<section class="print-sheet" aria-hidden="true">
      <header class="ps-head">${icon.kaabah}<div><h1>BORANG PERSETUJUAN / KEIZINAN PESERTA</h1><p>FIT FOR HAJJ · Salinan peserta</p></div></header>
      <p style="font-size:10pt"><b>Tajuk Penyelidikan:</b> ${esc(KJ.tajuk)}</p>
      <p style="font-size:10pt">Dengan menanda di bawah, saya mengesahkan bahawa:</p>
      <ol style="font-size:9.5pt;line-height:1.45">${KJ.persetujuan.map(t => `<li>${esc(t)}</li>`).join("")}</ol>
      <table class="ps-info"><tr><th>Nama peserta</th><td>${esc(c.namaPeserta)}</td></tr><tr><th>No. telefon</th><td>${esc(me.telefon || "")}</td></tr>
        <tr><th>Tarikh persetujuan</th><td>${fmtDT(c.consentAt)} (dalam talian, versi ${esc(c.versi)})</td></tr></table>
      <footer class="ps-foot">Persetujuan diberi secara dalam talian melalui aplikasi FIT FOR HAJJ. Segala maklumat dan data peribadi dianggap SULIT.</footer>
    </section>`;
  }

  function vKajian() {
    let body;
    if (st.kjErr) body = `<div class="card" style="display:grid;gap:12px;text-align:center"><p class="err">${esc(st.kjErr)}</p><button class="btn" data-act="kjretry">Cuba lagi</button></div>`;
    else if (!st.kj) body = `<div class="loading"><div class="spinner"></div>Memuatkan…</div>`;
    else body = kjConsentHTML(st.kj.consent) + kjPematHTML(st.kj.consent, st.kj.pemat) + kjPrintHTML(st.kj.consent);
    return `<section class="screen">
      <div><div class="eyebrow">Kajian & Soal Selidik</div><h1 style="font-size:28px">Penyelidikan pakej pendidikan senaman</h1>
        <p class="lead" lang="en" style="font-size:15px">${esc(KJ.tajuk)}</p></div>
      <div class="kj-steps"><span class="${st.kj && st.kj.consent && st.kj.consent.active ? "on" : ""}">1 · Borang Persetujuan</span><span class="${st.kj && st.kj.pemat ? "on" : ""}">2 · Soal Selidik PEMAT-P</span></div>
      ${body}
    </section>`;
  }

  async function kjSubmitConsent() {
    const err = $("#kj-err"), show = m => { err.textContent = m; err.hidden = false; };
    const ticks = [...document.querySelectorAll("[data-kjt]")].map(c => c.checked);
    st.kjTicks = ticks; st.kjNama = $("#kj-nama").value;
    if (!ticks.every(Boolean)) return show("Sila tandakan semua pernyataan.");
    const nama = st.kjNama.trim().replace(/\s+/g, " ");
    if (nama.length < 2) return show("Sila taip nama penuh anda.");
    st.kjBusy = true; render();
    try { const d = await API.call("saveConsent", { agree: true, namaPeserta: nama }); st.kj.consent = d.consent; UI.toast("Persetujuan disimpan. Terima kasih."); }
    catch (e) { st.kjBusy = false; render(); $("#kj-err").textContent = e.message; $("#kj-err").hidden = false; return; }
    st.kjBusy = false; render();
  }
  async function kjSubmitPemat() {
    const miss = KJ.items.find(i => !st.kjAns[i.n]);
    if (miss) { const e = $("#kjp-err"); e.textContent = `Sila jawab semua item. Item ${miss.n} belum dijawab.`; e.hidden = false; const q = $(`#kjq-${miss.n}`); q.classList.add("miss"); q.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    st.kjBusy = true; render();
    try { const d = await API.call("savePemat", { answers: st.kjAns }); st.kj.pemat = d.pemat; st.kjEdit = false; API.LS.del(kjDraftKey()); UI.toast("Jawapan dihantar. Terima kasih."); }
    catch (e) { st.kjBusy = false; render(); const x = $("#kjp-err"); x.textContent = e.message; x.hidden = false; return; }
    st.kjBusy = false; render(); window.scrollTo(0, 0);
  }
  function kjClick(e) {
    const o = e.target.closest("[data-kjn]");
    if (o) {
      st.kjAns[o.dataset.kjn] = o.dataset.kjv; API.LS.set(kjDraftKey(), st.kjAns);
      document.querySelectorAll(`[data-kjn="${o.dataset.kjn}"]`).forEach(b => b.setAttribute("aria-pressed", b === o));
      const q = $(`#kjq-${o.dataset.kjn}`); q.classList.add("done"); q.classList.remove("miss");
      const pr = $("#kj-prog"); if (pr) pr.textContent = kjProgress();
      return true;
    }
    const a = e.target.closest("[data-act]"); if (!a) return false;
    const act = a.dataset.act;
    if (act === "kjretry") { loadKajian(); return true; }
    if (act === "kjedit") { st.kjEdit = true; render(); return true; }
    if (act === "kjcancel") { st.kjEdit = false; st.kjAns = Object.assign({}, st.kj.pemat.answers); API.LS.del(kjDraftKey()); render(); return true; }
    if (act === "kjprint") { window.print(); return true; }
    if (act === "kjwithdraw") {
      if (!st.kjWdArm) { st.kjWdArm = true; render(); return true; }
      st.kjWdArm = false;
      API.call("withdrawConsent").then(d => { st.kj.consent = d.consent; st.kjEdit = false; UI.toast("Anda telah menarik diri daripada penyelidikan."); render(); })
        .catch(err => UI.toast(err.message, "err"));
      return true;
    }
    return false;
  }

  function vDiari() {
    return `<section class="screen">
      <div><div class="eyebrow">Langkah 3</div><h1 style="font-size:28px">Diari Senaman</h1></div>
      ${UI.diariHTML(me, recs(), st)}
    </section>`;
  }

  /* ---------- render ---------- */
  const VIEWS = { home: vHome, ujian: vUjianList, ujianDetail: vUjianDetail, senaman: vSenamanList, senamanDetail: vSenamanDetail, diari: vDiari, kajian: vKajian };
  function render() {
    if (TT.id) ttStop(false);
    $("#who").innerHTML = `${esc(me.nama.split(" ")[0])}<br><span style="opacity:.75">${esc(me.umur)} thn</span>`;
    app.innerHTML = st.loaded ? VIEWS[st.view]() : vLoading();
    const sect = { home: "home", ujian: "ujian", ujianDetail: "ujian", senaman: "senaman", senamanDetail: "senaman", diari: "diari", kajian: "kajian" }[st.view];
    document.querySelectorAll(".tabbar a").forEach(a => a.dataset.sect === sect ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
    paintSync();
  }
  // kemas kini senarai rekod sahaja (tanpa kacau borang yang sedang diisi)
  function renderList() {
    const box = $("#recs");
    if (!box) return render();
    if (st.view === "ujianDetail") {
      const t = TESTS.find(x => x.id === st.id);
      box.innerHTML = recList(recs().filter(r => r.type === "test" && r.itemId === t.id).sort(UI.byDateDesc), t.fields, true, t);
    } else if (st.view === "senamanDetail") {
      const e = EXS.find(x => x.id === st.id);
      box.innerHTML = recList(recs().filter(r => r.type === "ex" && r.itemId === e.id).sort(UI.byDateDesc).slice(0, 15), e.fields, false);
    } else render();
  }

  function paintSync() {
    const b = $("#sync"), s = Store.status();
    if (s.pending) {
      b.hidden = false;
      b.className = "sync" + (s.syncing ? " busy" : s.offline ? " off" : "");
      b.textContent = s.syncing ? `Menghantar… (${s.pending})` : `Belum sync (${s.pending})`;
      b.title = s.offline ? "Tiada sambungan. Akan dihantar semula bila ada internet. Tekan untuk cuba sekarang." : "Tekan untuk hantar sekarang";
    } else if (s.offline) {
      b.hidden = false; b.className = "sync off"; b.textContent = "Luar talian"; b.title = "Tiada sambungan internet";
    } else b.hidden = true;
  }

  /* ---------- store events ---------- */
  Store.on((type, data) => {
    if (type === "status") paintSync();
    if (type === "change") { if (st.loaded) renderList(); paintSync(); }
    if (type === "error") UI.toast(data, "err");
    if (type === "auth") { location.replace("index.html?tamat=1"); }
  });

  function load() {
    st.loadErr = null;
    if (!st.loaded) render();
    Store.refresh().then(() => {
      me = API.getUser() || me;
      const first = !st.loaded;
      st.loaded = true;
      if (first) render();
      else { // jangan ganggu borang
        if (st.view === "ujianDetail" || st.view === "senamanDetail") renderList(); else render();
      }
    }).catch(err => {
      if (err.code === "AUTH") { location.replace("index.html?tamat=1"); return; }
      if (!st.loaded) { st.loadErr = err.message; render(); }
      paintSync();
    });
  }

  /* ---------- tindakan ---------- */
  document.addEventListener("click", e => {
    if (st.view === "kajian" && kjClick(e)) return;
    const a = e.target.closest("[data-act]");
    if (a) {
      const act = a.dataset.act;
      if (UI.diariClick(a, st, render)) return;
      if (act === "a2hs-hide") { API.LS.set(A2HS_KEY, 1); render(); return; }
      if (act === "a2hs-install") {
        if (!installEvt) return;
        const ev = installEvt; installEvt = null; ev.prompt();
        (ev.userChoice || Promise.resolve({})).then(c => { if (c.outcome === "accepted") { API.LS.set(A2HS_KEY, 1); UI.toast("Ikon Fit For Hajj ditambah ke skrin utama."); } render(); });
        return;
      }
      if (act === "logout") {
        const n = Store.status().pending;
        if (n && !st.logoutArm) { st.logoutArm = true; a.textContent = "Keluar juga?"; UI.toast(`Ada ${n} rekod belum sync. Tekan sekali lagi untuk keluar.`, "err"); setTimeout(() => { st.logoutArm = false; a.textContent = "Keluar"; }, 5000); return; }
        a.disabled = true; API.logout().then(() => location.replace("index.html"));
        return;
      }
      if (act === "retry") { load(); return; }
      if (act === "talk") { ttStart(a.dataset.for); return; }
      if (act === "talkstop") { ttStop(true); return; }
      if (act === "rpe") { const id = a.dataset.for; $(`#${id}`).value = a.dataset.v; document.querySelectorAll(`[data-act="rpe"][data-for="${id}"]`).forEach(b => b.setAttribute("aria-pressed", b === a)); return; }
      if (act === "tickall") { const bs = [...document.querySelectorAll("#e-tamb input[type=checkbox]")]; const all = bs.every(b => b.checked); bs.forEach(b => { b.checked = !all; syncTk(b); }); a.textContent = all ? "Tandakan semua" : "Buang semua tanda"; return; }
      if (act === "yt") {
        const id = a.dataset.v;
        a.outerHTML = `<div class="yt on"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1" title="Video panduan" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
        return;
      }
      if (act === "edit") {
        st.editing = a.dataset.rid; st.pendingDel = null; render();
        const f = $("form.card"); if (f) f.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (act === "cancelEdit") { st.editing = null; render(); return; }
      if (act === "del") {
        const rid = a.dataset.rid;
        if (st.pendingDel === rid) {
          st.pendingDel = null;
          if (st.editing === rid) { st.editing = null; Store.remove(rid); render(); } else Store.remove(rid);
          UI.toast("Dipadam");
        } else { st.pendingDel = rid; renderList(); }
        return;
      }
      return;
    }
    if (e.target.closest("#sync")) { Store.flush(); return; }
    const f = e.target.closest("#fase button");
    if (f) { if (!st.editing) st.fase = f.dataset.f; document.querySelectorAll("#fase button").forEach(b => b.setAttribute("aria-pressed", b === f)); }
  });

  function syncTk(cb) { const row = cb.closest(".tk"); if (!row) return; row.classList.toggle("on", cb.checked); row.querySelector(".ti").hidden = !cb.checked; }
  document.addEventListener("change", e => { if (e.target.matches("#e-tamb input[type=checkbox]")) syncTk(e.target); });

  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".yt[data-act=yt]")) { e.preventDefault(); e.target.click(); }
  });

  document.addEventListener("submit", e => {
    e.preventDefault();
    const form = e.target;
    if (form.id === "kjConsent") { kjSubmitConsent(); return; }
    if (form.id === "kjPemat") { kjSubmitPemat(); return; }
    if (form.id === "testForm") {
      const t = TESTS.find(x => x.id === st.id);
      const { v, err } = readFields(t.fields, "t");
      const errEl = $("#t-err");
      const date = $("#t-date").value;
      const fase = (document.querySelector('#fase button[aria-pressed="true"]') || {}).dataset?.f || "PRE";
      const preRec = recs().find(r => r.type === "test" && r.itemId === t.id && r.fase === "PRE");
      if (fase === "PRE" && preRec && preRec.recordId !== st.editing) { errEl.textContent = `Ujian PRE sudah direkod pada ${fmt(preRec.date)}. Pilih POST, atau Edit rekod PRE sedia ada.`; errEl.hidden = false; return; }
      const bad = err || dateErr(date, "#t-date");
      if (bad) { errEl.textContent = bad.msg; errEl.hidden = false; bad.el && bad.el.focus(); return; }
      const rec = { type: "test", itemId: t.id, fase, date, values: v, nota: $("#t-nota").value.trim() };
      if (st.editing) { Store.update(st.editing, rec); st.editing = null; UI.toast("Perubahan disimpan"); }
      else { Store.add(rec); st.fase = fase; UI.toast(`Skor ${fase} disimpan`); }
      render();
      const r = $("#recs"); if (r) r.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (form.id === "exForm") {
      const ex = EXS.find(x => x.id === st.id);
      const { v, err } = readFields(ex.fields, "e");
      const errEl = $("#e-err");
      const date = $("#e-date").value;
      const bad = err || dateErr(date, "#e-date");
      if (bad) { errEl.textContent = bad.msg; errEl.hidden = false; bad.el && bad.el.focus(); return; }
      const tr = readTambahan(ex);
      if (!err && tr.err) { errEl.textContent = tr.err.msg; errEl.hidden = false; tr.err.el.focus(); return; }
      const tamb = tr.list;
      const rec = { type: "ex", itemId: ex.id, date, values: v, nota: $("#e-nota").value.trim(), tambahan: tamb };
      if (st.editing) { Store.update(st.editing, rec); st.editing = null; UI.toast("Perubahan disimpan"); }
      else { Store.add(rec); UI.toast("Disimpan"); }
      render();
      const r = $("#recs"); if (r) r.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  function dateErr(d, sel) {
    const el = $(sel);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { msg: "Sila pilih tarikh.", el };
    if (d > today()) return { msg: "Tarikh tidak boleh pada masa hadapan.", el };
    if (d < "2020-01-01") return { msg: "Tarikh tidak sah.", el };
    return null;
  }

  // segar semula bila app dibuka semula (cth. tukar tab telefon)
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && st.loaded) Store.refresh().then(() => { if (st.view !== "ujianDetail" && st.view !== "senamanDetail") render(); else renderList(); }).catch(() => paintSync());
  });

  onRoute();
  load();
})();
