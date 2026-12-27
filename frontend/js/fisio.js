/* FIT FOR HAJJ — dashboard fisio */
(function () {
  const { $, esc, fmt, icon } = UI;
  const app = $("#app");
  const K_FILTER = "ffh_fisio_f";
  const { TESTS, EXS, KOMP } = FFH_DATA;
  const FKEYS = ["negeri", "bandar", "lokasiKursus", "tarikhKursus"];
  const FLABEL = { negeri: "Negeri", bandar: "Bandar", lokasiKursus: "Lokasi", tarikhKursus: "Tarikh kursus" };

  if (!API.getToken()) { location.replace("index.html"); return; }

  const st = {
    view: "list", id: null, me: API.getUser(),
    users: null, negeri: [], today: null, usersErr: null,
    f: Object.assign({ negeri: "", bandar: "", lokasiKursus: "", tarikhKursus: "" }, (() => { const v = API.LS.get(K_FILTER, null); return v && typeof v === "object" ? v : {}; })()), q: "",
    detail: null, detailErr: null, diariTab: "ujian", weekOffset: 0,
    summary: null, summaryErr: null, summaryK: null,
    kajian: null, kajianErr: null, kajianK: null
  };

  /* ---------- router ---------- */
  function parseHash() {
    const p = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (p[0] === "jemaah" && p[1]) return ["detail", decodeURIComponent(p[1])];
    if (p[0] === "ringkasan") return ["summary", null];
    if (p[0] === "kajian") return ["kajian", null];
    return ["list", null];
  }
  function onRoute() {
    const [v, id] = parseHash();
    st.view = v; st.id = id;
    if (v === "detail" && (!st.detail || st.detail.user.userId !== id)) { st.detail = null; st.detailErr = null; st.weekOffset = 0; loadDetail(id); }
    if (v === "summary" && st.summaryK !== fKey()) loadSummary();
    if (v === "kajian" && st.kajianK !== fKey()) loadKajian();
    if ((v === "list" || v === "summary" || v === "kajian") && !st.users) loadUsers();
    render(); window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", onRoute);

  /* ---------- data ---------- */
  async function loadUsers() {
    st.usersErr = null;
    try {
      const d = await API.call("listUsers");
      st.users = d.users; st.negeri = d.negeri || []; st.today = d.today;
    } catch (err) { if (!handleAuth(err)) st.usersErr = err.message; }
    if (st.view === "list" || st.view === "summary" || st.view === "kajian") render();
  }
  async function loadDetail(id) {
    try { st.detail = await API.call("getUserRecords", { userId: id }); }
    catch (err) { if (!handleAuth(err)) st.detailErr = err.message; }
    if (st.view === "detail" && st.id === id) render();
  }
  async function loadSummary() {
    const k = fKey();
    st.summary = null; st.summaryErr = null; st.summaryK = k;
    try { const d = await API.call("groupSummary", Object.assign({}, st.f)); if (st.summaryK === k) st.summary = d; }
    catch (err) { if (!handleAuth(err)) st.summaryErr = err.message; }
    if (st.view === "summary") render();
  }
  async function loadKajian() {
    const k = fKey();
    st.kajian = null; st.kajianErr = null; st.kajianK = k;
    try { const d = await API.call("listKajian", Object.assign({}, st.f)); if (st.kajianK === k) st.kajian = d; }
    catch (err) { if (!handleAuth(err)) st.kajianErr = err.message; }
    if (st.view === "kajian") render();
  }
  function handleAuth(err) {
    if (err.code === "AUTH") { location.replace("index.html?tamat=1"); return true; }
    if (err.code === "FORBIDDEN") { st.forbidden = true; render(); return true; }
    return false;
  }

  /* ---------- muat turun CSV (dibuka terus dalam Excel) ---------- */
  const VCOLS = [["skor", "Sit & Reach skor (cm)"], ["jarak", "6MWT jarak (m)"], ["hrPre", "HR sebelum (bpm)"], ["hrPeak", "Peak HR (bpm)"],
    ["talkRest", "Talk test rehat (kiraan)"], ["talkEx", "Talk test exertion (kiraan)"], ["kanan", "Kanan (kali/saat)"], ["kiri", "Kiri (kali/saat)"],
    ["pushup", "1-Minute Push-Up (kali)"], ["bilangan", "Bilangan (kali)"], ["ulangan", "Ulangan (kali)"], ["sesi", "Set hari ini - Sit & Reach"],
    ["set", "Set"], ["minit", "Tempoh (minit)"], ["langkah", "Langkah"], ["talk", "Talk test berjalan (kiraan)"], ["talkMin", "Talk test pada minit ke-"],
    ["rpe", "RPE (1-10)"], ["namaSenaman", "Nama senaman lain"]];
  const RAW = v => ({ raw: v });
  const telCell = t => t ? RAW(`="${String(t).replace(/\D/g, "")}"`) : ""; // kekalkan sifar depan dalam Excel
  function cell(v) {
    if (v && typeof v === "object" && "raw" in v) return v.raw;
    let x = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(x)) x = "'" + x;             // elak formula injection
    return /[",\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
  }
  function download(name, head, rows) {
    const text = "\ufeff" + [head, ...rows].map(r => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
    UI.toast(`${rows.length} baris dimuat turun`);
  }
  const fname = what => `fit-for-hajj_${what}_${[st.f.negeri, st.f.bandar, st.f.tarikhKursus].filter(Boolean).join("_").replace(/[^A-Za-z0-9_-]+/g, "-") || "semua"}_${UI.today()}.csv`;
  const PROFIL_H = ["Nama", "No. telefon", "Umur", "Jantina", "Negeri", "Bandar", "Lokasi kursus", "Tarikh kursus"];
  const profil = u => [u.nama, telCell(u.telefon), u.umur, u.jantina === "L" ? "Lelaki" : "Perempuan", u.negeri, u.bandar, u.lokasiKursus, u.tarikhKursus];
  function itemLabel(r) {
    if (r.type === "test") { const t = TESTS.find(x => x.id === r.itemId); return [`Ujian`, t ? `Komponen ${t.k}` : "", t ? t.name : r.itemId]; }
    const e = EXS.find(x => x.id === r.itemId);
    return ["Senaman", e && e.k ? `Komponen ${e.k}` : "Tambahan", e ? (e.id === "other" ? `Lain-lain: ${(r.values || {}).namaSenaman || ""}` : e.name) : r.itemId];
  }
  function recordRows(users, records) {
    const byId = Object.fromEntries(users.map(u => [u.userId, u]));
    return records.filter(r => byId[r.userId]).sort((a, b) => (byId[a.userId].nama.localeCompare(byId[b.userId].nama)) || String(a.date).localeCompare(String(b.date)))
      .map(r => [...profil(byId[r.userId]), ...itemLabel(r), r.fase || "", r.date, ...VCOLS.map(([k]) => (r.values || {})[k] ?? ""),
        (r.tambahan || []).join("; "), r.nota || "", r.createdAt ? String(r.createdAt).slice(0, 10) : ""]);
  }
  const RECORD_H = [...PROFIL_H, "Jenis", "Komponen", "Ujian / Senaman", "Fasa", "Tarikh", ...VCOLS.map(c => c[1]), "Senaman tambahan (intensiti)", "Nota / Catatan", "Direkod pada"];

  function dlPeserta() {
    const list = filtered();
    const tcols = []; TESTS.forEach(t => t.rank.forEach(k => { const f = t.fields.find(x => x.key === k); tcols.push({ t, k, lab: `${t.name} ${f.label} (${f.unit})` }); }));
    const head = [...PROFIL_H, "PRE siap (/5)", "POST siap (/5)", "Hari aktif 7 hari lepas", "Jumlah log senaman", "Log terakhir",
      ...tcols.flatMap(c => [`${c.lab} PRE`, `${c.lab} POST terbaik`])];
    const rows = list.map(u => [...profil(u), u.pre, u.post, u.active7, u.nLogs, u.lastLog || "",
      ...tcols.flatMap(c => { const r = (u.res || {})[c.t.id] || {}; return [r.pre ? r.pre.v[c.k] ?? "" : "", r.post ? r.post.v[c.k] ?? "" : ""]; })]);
    download(fname("peserta"), head, rows);
  }
  async function dlRekod(btn) {
    const ids = new Set(filtered().map(u => u.userId));
    const old = btn.textContent; btn.disabled = true; btn.innerHTML = `<span class="spinner sm"></span> Menyediakan…`;
    try {
      const d = await API.call("exportData", Object.assign({}, st.f), { timeout: 60000 });
      const users = d.users.filter(u => ids.has(u.userId));
      download(fname("semua-rekod"), RECORD_H, recordRows(users, d.records));
    } catch (err) { if (!handleAuth(err)) UI.toast("Gagal memuat turun: " + err.message, "err"); }
    finally { btn.disabled = false; btn.textContent = old; }
  }
  function dlSatu() {
    const u = st.detail.user;
    download(`fit-for-hajj_${u.nama.replace(/[^A-Za-z0-9]+/g, "-")}_${UI.today()}.csv`, RECORD_H,
      recordRows([u], (st.detail.records || []).map(r => Object.assign({ userId: u.userId }, r))));
  }

  /* ---------- views ---------- */
  const loading = msg => `<div class="loading"><div class="spinner"></div>${esc(msg)}</div>`;
  const errBox = (msg, act) => `<div class="card" style="display:grid;gap:12px;text-align:center"><p class="err">${esc(msg)}</p><button class="btn" data-act="${act}">Cuba lagi</button></div>`;

  function nav() {
    return `<div class="ftabs tabs" role="navigation" aria-label="Menu fisio">
      <a class="btn sm ${st.view === "list" || st.view === "detail" ? "navy" : "ghost"}" href="#/">Senarai jemaah</a>
      <a class="btn sm ${st.view === "summary" ? "navy" : "ghost"}" href="#/ringkasan">Ringkasan</a>
      <a class="btn sm ${st.view === "kajian" ? "navy" : "ghost"}" href="#/kajian">Kajian & Soal Selidik</a>
    </div>`;
  }
  const fKey = () => JSON.stringify(FKEYS.map(k => st.f[k]));
  const fLabel = () => FKEYS.map(k => st.f[k] && (k === "tarikhKursus" ? fmt(st.f[k]) : st.f[k])).filter(Boolean).join(" · ");
  // Dropdown berantai Negeri → Bandar → Lokasi → Tarikh, pilihan diambil daripada jemaah yang berdaftar
  function filterBar(extra) {
    const us = st.users || [];
    const sel = (k, i) => {
      const prev = FKEYS.slice(0, i);
      const ok = prev.every(p => st.f[p]);
      const vals = ok ? [...new Set(us.filter(u => prev.every(p => u[p] === st.f[p])).map(u => u[k]).filter(Boolean))].sort() : [];
      const lab = v => k === "tarikhKursus" ? fmt(v) : v;
      return `<div class="field"><label for="f-${k}">${FLABEL[k]}</label><select id="f-${k}" data-fk="${k}" ${ok && vals.length ? "" : "disabled"}>
        <option value="">${ok ? "Semua" : `Pilih ${FLABEL[FKEYS[i - 1]].toLowerCase()} dahulu`}</option>${vals.map(v => `<option value="${esc(v)}" ${v === st.f[k] ? "selected" : ""}>${esc(lab(v))}</option>`).join("")}</select></div>`;
    };
    const nOn = FKEYS.filter(k => st.f[k]).length;
    const open = st.fOpen ?? !window.matchMedia("(max-width:760px)").matches;
    return `<details class="card fbar" id="fbar" ${open ? "open" : ""}>
      <summary class="fsum"><b>Tapisan, carian &amp; muat turun</b>${nOn ? ` <span class="pill part">${nOn} tapisan</span>` : ""}</summary>
      <div class="fgrid">${FKEYS.map(sel).join("")}</div>
      <div class="fgrid2">${extra || ""}
        ${nOn ? `<button class="btn ghost sm" data-act="fclear">Kosongkan tapisan</button>` : ""}</div>
    </details>`;
  }
  const pill = (n, total) => `<span class="pill ${n >= total ? "ok" : n > 0 ? "part" : ""}">${n >= total ? "✓ Siap" : `${n}/${total}`}</span>`;

  function filtered() {
    const q = st.q.trim().toLowerCase();
    return (st.users || []).filter(u => FKEYS.every(k => !st.f[k] || u[k] === st.f[k]) && (!q || u.nama.toLowerCase().includes(q) || (u.telefon || "").includes(q) || [u.bandar, u.lokasiKursus].join(" ").toLowerCase().includes(q)));
  }
  // Keputusan ujian: ukuran utama setiap ujian (PRE terkini, POST terbaik)
  const fmtV = (t, v) => t.rank.map(k => v[k] ?? "—").join("/");
  function resCell(u, t) {
    const r = (u.res || {})[t.id];
    if (!r) return `<td class="res"><span class="note">—</span></td>`;
    const a = r.pre, b = r.post;
    let d = "";
    if (a && b && t.rank.length === 1) {
      const k = t.rank[0], x = Number(b.v[k]) - Number(a.v[k]);
      if (isFinite(x)) d = ` <b class="delta ${x > 0 ? "up" : x < 0 ? "down" : ""}">${x > 0 ? "+" : ""}${+x.toFixed(1)}</b>`;
    }
    return `<td class="res">
      <div><span class="tag">PRE</span> ${a ? `<b>${esc(fmtV(t, a.v))}</b>` : `<span class="note">—</span>`}</div>
      <div><span class="tag post">POST</span> ${b ? `<b>${esc(fmtV(t, b.v))}</b>${d}${r.nPost > 1 ? ` <span class="note">(${r.nPost}×)</span>` : ""}` : `<span class="note">—</span>`}</div></td>`;
  }
  const SHORT = { sitreach: "S&R", "6mwt": "6MWT", armcurl: "Arm", chairstand: "Chair", olstand: "OLS" };
  const TCOLS = TESTS.map(t => ({ t, short: SHORT[t.id] || t.name, h: { sitreach: "Sit &amp; Reach<br><small>cm</small>", "6mwt": "6MWT<br><small>jarak m</small>", armcurl: "Arm Curl<br><small>kanan/kiri</small>", chairstand: "Chair Stand<br><small>kali</small>", olstand: "One-Leg Stand<br><small>kanan/kiri saat</small>" }[t.id] || esc(t.name) }));
  // Paparan kad (telefon)
  function cardsHTML() {
    const list = filtered();
    if (!list.length) return `<div class="empty">Tiada jemaah dijumpai.</div>`;
    return list.map(u => `<div class="ucard" data-uid="${esc(u.userId)}">
      <div class="uc-head"><div><button class="namebtn" data-open="${esc(u.userId)}">${esc(u.nama)}</button><div class="note">${esc(u.umur)} thn · ${u.jantina === "L" ? "L" : "P"} · ${esc(u.telefon)}</div></div>
        <div class="uc-pills"><span class="note">PRE</span> ${pill(u.pre, u.testTotal)}<span class="note">POST</span> ${pill(u.post, u.testTotal)}</div></div>
      ${u.negeri ? `<div class="note"><b>${esc(u.bandar)}</b>, ${esc(u.negeri)} · ${esc(u.lokasiKursus)} · ${fmt(u.tarikhKursus)}</div>` : ""}
      <table class="uc-res"><thead><tr><th></th>${TCOLS.map(c => `<th>${esc(c.short)}</th>`).join("")}</tr></thead><tbody>
        ${["pre", "post"].map(f => `<tr><th>${f.toUpperCase()}</th>${TCOLS.map(c => { const r = (u.res || {})[c.t.id]; const x = r && r[f]; return `<td>${x ? esc(fmtV(c.t, x.v)) : "—"}</td>`; }).join("")}</tr>`).join("")}
      </tbody></table>
      <div class="uc-foot note">Aktif <b>${u.active7}</b>/7 hari · Log terakhir ${fmt(u.lastLog)}</div>
    </div>`).join("");
  }
  function rowsHTML() {
    const list = filtered();
    if (!list.length) return `<tr><td colspan="${5 + TCOLS.length}" style="text-align:center;padding:20px" class="note">Tiada jemaah dijumpai.</td></tr>`;
    return list.map(u => `<tr data-uid="${esc(u.userId)}">
      <td><button class="namebtn" data-open="${esc(u.userId)}">${esc(u.nama)}</button><br><span class="note">${esc(u.umur)} thn · ${u.jantina === "L" ? "L" : "P"} · ${esc(u.telefon)}</span></td>
      <td class="wrap lok">${u.negeri ? `<b>${esc(u.bandar)}</b>, ${esc(u.negeri)}<br><span class="note">${esc(u.lokasiKursus)} · ${fmt(u.tarikhKursus)}</span>` : "—"}</td>
      ${TCOLS.map(c => resCell(u, c.t)).join("")}
      <td class="siap"><div><span class="note">PRE</span> ${pill(u.pre, u.testTotal)}</div><div><span class="note">POST</span> ${pill(u.post, u.testTotal)}</div></td>
      <td><b>${u.active7}</b>/7</td><td>${fmt(u.lastLog)}</td></tr>`).join("");
  }
  function vList() {
    let body;
    if (st.usersErr) body = errBox(st.usersErr, "reloadUsers");
    else if (!st.users) body = loading("Memuatkan senarai jemaah…");
    else {
      const list = filtered();
      const act3 = list.filter(u => u.active7 >= 3).length;
      body = `
        <div class="kpis">
          <div class="stat"><b>${list.length}</b><span>Jemaah</span></div>
          <div class="stat"><b>${list.filter(u => u.pre >= u.testTotal).length}</b><span>PRE lengkap</span></div>
          <div class="stat"><b>${list.filter(u => u.post >= u.testTotal).length}</b><span>POST lengkap</span></div>
          <div class="stat"><b>${list.length ? Math.round(act3 / list.length * 100) : 0}%</b><span>Aktif ≥3 hari (7 hari lepas)</span></div>
        </div>
        ${filterBar(`<div class="field" style="flex:1 1 260px"><label for="fq">Cari nama / telefon</label><input type="search" id="fq" value="${esc(st.q)}" placeholder="Taip untuk cari…"></div>
          <button class="btn ghost sm" data-act="reloadUsers">Muat semula</button>
          <button class="btn navy sm" data-act="dlPeserta" ${list.length ? "" : "disabled"}>Muat turun peserta (CSV)</button>
          <button class="btn navy sm" data-act="dlRekod" ${list.length ? "" : "disabled"}>Muat turun semua rekod ujian &amp; senaman (CSV)</button>`)}
        <div class="tbl-wrap dwrap"><table class="dtable"><thead><tr><th>Nama</th><th>Lokasi kursus</th>${TCOLS.map(c => `<th>${c.h}</th>`).join("")}<th>Ujian siap</th><th>Hari aktif<br><small>7 hari</small></th><th>Log terakhir</th></tr></thead>
        <tbody id="ulist">${rowsHTML()}</tbody></table></div>
        <div class="ucards" id="ucards">${cardsHTML()}</div>
        <p class="note" style="margin:0">Keputusan: PRE = ujian pertama; POST = skor terbaik (bilangan ujian POST dalam kurungan). <span class="delta up">Hijau</span> = meningkat, <span class="delta down">merah</span> = menurun. Ujian siap = kelima-lima ujian ada rekod. Klik nama untuk diari penuh.</p>`;
    }
    return `<section class="screen">
      <div><div class="eyebrow">Dashboard Fisio</div><h1 style="font-size:28px">Senarai Jemaah</h1>${fLabel() ? `<p class="note" style="margin:4px 0 0">${esc(fLabel())}</p>` : ""}</div>
      ${nav()}${body}</section>`;
  }

  function vDetail() {
    const back = `<a class="back" href="#/" style="text-decoration:none">${icon.back} Senarai jemaah</a>`;
    if (st.detailErr) return `<section class="screen">${back}${errBox(st.detailErr, "reloadDetail")}</section>`;
    if (!st.detail) return `<section class="screen">${back}${loading("Memuatkan diari jemaah…")}</section>`;
    const u = st.detail.user, rs = st.detail.records || [];
    const tests = rs.filter(r => r.type === "test"), exs = rs.filter(r => r.type === "ex");
    const days = new Set(exs.map(r => r.date)).size;
    const last = rs.reduce((m, r) => r.date > m ? r.date : m, "");
    return `<section class="screen">
      ${nav()}${back}
      <div class="formhead"><div><div class="eyebrow">Diari jemaah · paparan sahaja</div><h1 style="font-size:26px">${esc(u.nama)}</h1></div>
        <button class="btn navy sm" data-act="dlSatu" ${rs.length ? "" : "disabled"}>Muat turun rekod peserta (CSV)</button></div>
        <p class="note" style="margin:4px 0 0">Tel: ${esc(u.telefon)} · ${u.negeri ? `Kursus: ${esc(u.lokasiKursus)}, ${esc(u.bandar)}, ${esc(u.negeri)} · ${fmt(u.tarikhKursus)}` : "Lokasi kursus belum diisi"}</p></div>
      <div class="kpis">
        <div class="stat"><b>${tests.length}</b><span>Rekod ujian (PRE ${tests.filter(r => r.fase === "PRE").length} · POST ${tests.filter(r => r.fase === "POST").length})</span></div>
        <div class="stat"><b>${exs.length}</b><span>Log senaman</span></div>
        <div class="stat"><b>${days}</b><span>Hari bersenam (keseluruhan)</span></div>
        <div class="stat"><b>${fmt(last)}</b><span>Rekod terakhir</span></div>
      </div>
      <p class="note" style="margin:0"><b>Laporan Ujian:</b> PRE vs POST terbaik dan sejarah semua ujian (termasuk HR, talk test dan catatan). <b>Rekod Senaman:</b> grid mingguan (tekan ‹ untuk minggu lepas) dan semua log senaman (termasuk senaman tambahan, intensiti, RPE dan nota).</p>
      ${UI.diariHTML(u, rs, st, { readOnly: true })}
    </section>`;
  }

  function vSummary() {
    let body;
    if (st.summaryErr) body = errBox(st.summaryErr, "reloadSummary");
    else if (!st.summary) body = loading("Mengira ringkasan…");
    else {
      const s = st.summary;
      const f1 = v => v == null ? "—" : String(v);
      let last = "";
      const rows = s.rows.map(r => {
        const first = r.testId !== last; last = r.testId;
        const cls = r.better === "up" && r.diffAvg ? (r.diffAvg > 0 ? "up" : "down") : "";
        const span = s.rows.filter(x => x.testId === r.testId).length;
        return `<tr>${first ? `<td rowspan="${span}"><b>${esc(r.testName)}</b></td>` : ""}<td class="sub">${esc(r.label)} (${esc(r.unit)})</td>
          <td>${f1(r.preAvg)} <span class="note">n=${r.preN}</span></td><td>${f1(r.postAvg)} <span class="note">n=${r.postN}</span></td>
          <td class="delta ${cls}">${r.diffAvg == null ? "—" : (r.diffAvg > 0 ? "+" : "") + r.diffAvg} <span class="note">n=${r.pairN}</span></td></tr>`;
      }).join("");
      body = `
        ${filterBar(`<button class="btn ghost sm" data-act="reloadSummary">Muat semula</button>`)}
        <div class="kpis">
          <div class="stat"><b>${s.total}</b><span>Jemaah</span></div>
          <div class="stat"><b>${s.pctActive3}%</b><span>Aktif ≥3 hari seminggu (${s.active3}/${s.total})</span></div>
          <div class="stat"><b>${s.preDone}</b><span>PRE lengkap</span></div>
          <div class="stat"><b>${s.postDone}</b><span>POST lengkap</span></div>
        </div>
        <div class="sec"><h2>Purata PRE vs POST</h2>
          <p class="note" style="margin:-4px 0 10px">Skor terkini setiap jemaah bagi setiap fasa. Beza = purata perubahan bagi jemaah yang ada kedua-dua PRE dan POST (n berpasangan). Tempoh aktiviti: ${fmt(s.from)} – ${fmt(s.today)}.</p>
          <div class="tbl-wrap"><table><thead><tr><th>Ujian</th><th>Ukuran</th><th>Purata PRE</th><th>Purata POST</th><th>Purata beza</th></tr></thead><tbody>${rows}</tbody></table></div>
        </div>`;
    }
    return `<section class="screen">
      <div><div class="eyebrow">Dashboard Fisio</div><h1 style="font-size:28px">Ringkasan</h1><p class="note" style="margin:4px 0 0">${fLabel() ? esc(fLabel()) : "Semua lokasi & tarikh kursus"}</p></div>
      ${nav()}${body}</section>`;
  }

  /* ---------- Kajian & Soal Selidik ---------- */
  const KJ = window.FFH_KAJIAN;
  const dt = v => v ? fmt(String(v).slice(0, 10)) : "—";
  const KJ_STATUS = p => p.consent && p.consent.active ? "Bersetuju" : p.consent && p.consent.withdrawnAt ? "Tarik diri" : "—";
  function kjStats(list) {
    const act = list.filter(p => p.consent && p.consent.active), done = act.filter(p => p.pemat);
    const avg = k => { const v = done.map(p => p.pemat[k]).filter(x => x != null && x !== ""); return v.length ? Math.round(v.reduce((a, b) => a + Number(b), 0) / v.length * 10) / 10 : null; };
    const items = KJ.items.map(i => {
      let ag = 0, n = 0, na = 0;
      done.forEach(p => { const v = p.pemat.answers[i.n]; if (v === "1") { ag++; n++; } else if (v === "0") n++; else if (v === "NA") na++; });
      return { i, ag, n, na, pct: n ? Math.round(ag / n * 1000) / 10 : null };
    });
    return { act, done, withdrawn: list.filter(p => p.consent && p.consent.withdrawnAt).length, uAvg: avg("uPct"), aAvg: avg("aPct"), items };
  }
  function dlKajian() {
    const list = st.kajian.peserta;
    const head = [...PROFIL_H, "Status persetujuan", "Nama dalam borang", "Ketua Jabatan/Penyelia diberitahu", "Versi borang", "Tarikh persetujuan", "Tarikh tarik diri",
      "PEMAT-P dihantar", ...KJ.items.map(i => `Item ${i.n}`), "Kebolehfahaman mata", "Kebolehfahaman maks", "Kebolehfahaman (%)",
      "Kebolehgunaan tindakan mata", "Kebolehgunaan tindakan maks", "Kebolehgunaan tindakan (%)"];
    const rows = list.map(p => { const c = p.consent || {}, m = p.pemat;
      return [...profil(p), KJ_STATUS(p), c.namaPeserta || "", c.ketuaJabatan || "", c.versi || "", c.consentAt ? String(c.consentAt).slice(0, 10) : "", c.withdrawnAt ? String(c.withdrawnAt).slice(0, 10) : "",
        m ? String(m.updatedAt).slice(0, 10) : "", ...KJ.items.map(i => m ? (m.answers[i.n] === "NA" ? "N/A" : m.answers[i.n] ?? "") : ""),
        m ? m.uPts : "", m ? m.uMax : "", m ? m.uPct ?? "" : "", m ? m.aPts : "", m ? m.aMax : "", m ? m.aPct ?? "" : ""]; });
    download(fname("kajian-pemat"), head, rows);
  }
  function vKajian() {
    let body;
    if (st.kajianErr) body = errBox(st.kajianErr, "reloadKajian");
    else if (!st.kajian) body = loading("Memuatkan data kajian…");
    else {
      const q = st.q.trim().toLowerCase();
      const list = st.kajian.peserta.filter(p => !q || p.nama.toLowerCase().includes(q) || String(p.telefon).includes(q));
      const s = kjStats(list);
      const pct = v => v == null ? "—" : v + "%";
      const rows = list.map(p => { const m = p.pemat;
        return `<tr data-uid="${esc(p.userId)}"><td><b>${esc(p.nama)}</b><div class="note">${esc(p.telefon)}</div></td>
          <td class="sub">${esc([p.lokasiKursus, p.tarikhKursus ? fmt(p.tarikhKursus) : ""].filter(Boolean).join(" · ") || "—")}</td>
          <td>${p.consent && p.consent.active ? `<span class="pill ok">Bersetuju</span>` : p.consent && p.consent.withdrawnAt ? `<span class="pill">Tarik diri</span>` : "—"}<div class="note">${dt(p.consent && p.consent.consentAt)}</div></td>
          <td>${esc(p.consent ? p.consent.ketuaJabatan || "—" : "—")}</td>
          <td>${m ? `<span class="pill ok">✓</span><div class="note">${dt(m.updatedAt)}</div>` : `<span class="pill part">Belum</span>`}</td>
          <td>${m ? `<b>${pct(m.uPct)}</b> <span class="note">${m.uPts}/${m.uMax}</span>` : "—"}</td>
          <td>${m ? `<b>${pct(m.aPct)}</b> <span class="note">${m.aPts}/${m.aMax}</span>` : "—"}</td></tr>`; }).join("");
      let lastD = "";
      const itemRows = s.items.map(x => { const h = x.i.d !== lastD ? `<tr class="grp"><td colspan="5">${x.i.d === "U" ? "A. Kebolehfahaman" : "B. Kebolehgunaan tindakan"}</td></tr>` : ""; lastD = x.i.d;
        return h + `<tr><td>${x.i.n}</td><td class="sub">${esc(x.i.bm)}</td><td>${x.ag}/${x.n}</td><td>${x.na || "—"}</td><td><b>${pct(x.pct)}</b></td></tr>`; }).join("");
      body = `
        ${filterBar(`<button class="btn sm" data-act="dlKajian" ${list.length ? "" : "disabled"}>Muat turun data kajian (CSV)</button><button class="btn ghost sm" data-act="reloadKajian">Muat semula</button>`)}
        <div class="kpis">
          <div class="stat"><b>${s.act.length}</b><span>Bersetuju menyertai</span></div>
          <div class="stat"><b>${s.done.length}</b><span>PEMAT-P dihantar</span></div>
          <div class="stat"><b>${pct(s.uAvg)}</b><span>Purata kebolehfahaman</span></div>
          <div class="stat"><b>${pct(s.aAvg)}</b><span>Purata kebolehgunaan tindakan</span></div>
        </div>
        <p class="note" style="margin:0">Bahan dinilai: <b>${esc(KJ.bahan)}</b>. ${s.withdrawn ? `${s.withdrawn} peserta telah tarik diri (jawapan mereka tidak dikira dalam purata).` : ""} Skor = (mata Setuju ÷ item dinilai, tidak termasuk N/A) × 100.</p>
        <div class="sec"><h2>Peserta kajian</h2>
          ${list.length ? `<div class="tbl-wrap"><table class="kj-tbl"><thead><tr><th>Nama</th><th>Lokasi kursus</th><th>Persetujuan</th><th>Ketua Jabatan diberitahu</th><th>PEMAT-P</th><th>Kebolehfahaman</th><th>Tindakan</th></tr></thead><tbody>${rows}</tbody></table></div>`
            : `<p class="note">Belum ada peserta yang mengisi Borang Persetujuan${fLabel() ? " bagi tapisan ini" : ""}.</p>`}
        </div>
        ${s.done.length ? `<div class="sec"><h2>Analisis item PEMAT-P</h2>
          <p class="note" style="margin:-4px 0 10px">% Setuju = bilangan Setuju ÷ jawapan Setuju/Tidak setuju (N/A dikecualikan). Item rendah menunjukkan bahagian bahan yang perlu ditambah baik.</p>
          <div class="tbl-wrap"><table class="kj-items"><thead><tr><th>Item</th><th>Pernyataan</th><th>Setuju</th><th>N/A</th><th>% Setuju</th></tr></thead><tbody>${itemRows}</tbody></table></div></div>` : ""}`;
    }
    return `<section class="screen">
      <div><div class="eyebrow">Dashboard Fisio</div><h1 style="font-size:28px">Kajian & Soal Selidik</h1>
        <p class="note" style="margin:4px 0 0" lang="en">${esc(KJ.tajuk)}</p><p class="note" style="margin:2px 0 0">${fLabel() ? esc(fLabel()) : "Semua lokasi & tarikh kursus"}</p></div>
      ${nav()}${body}</section>`;
  }

  function vForbidden() {
    return `<section class="screen"><div class="card" style="display:grid;gap:12px;text-align:center">
      <h2>Akses fisio sahaja</h2><p class="note" style="margin:0">Akaun ini bukan akaun fisio. Minta pentadbir tukar <b>role</b> akaun anda kepada <b>fisio</b> dalam tab USERS di Google Sheet, kemudian log masuk semula.</p>
      <a class="btn" href="app.html">Buka app jemaah</a><button class="btn ghost" data-act="logout">Keluar</button></div></section>`;
  }

  function render() {
    if (st.forbidden) { app.innerHTML = vForbidden(); return; }
    app.innerHTML = st.view === "detail" ? vDetail() : st.view === "summary" ? vSummary() : st.view === "kajian" ? vKajian() : vList();
  }

  /* ---------- events ---------- */
  document.addEventListener("click", e => {
    const o = e.target.closest("[data-open]") || e.target.closest("[data-uid]");
    if (o && !e.target.closest("a")) { location.hash = "#/jemaah/" + encodeURIComponent(o.dataset.open || o.dataset.uid); return; }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    if (UI.diariClick(a, st, render)) return;
    const act = a.dataset.act;
    if (act === "logout") { a.disabled = true; API.logout().then(() => location.replace("index.html")); }
    if (act === "reloadUsers") { st.users = null; render(); loadUsers(); }
    if (act === "reloadDetail") { st.detail = null; st.detailErr = null; render(); loadDetail(st.id); }
    if (act === "reloadSummary") { st.summaryK = null; loadSummary(); render(); }
    if (act === "dlPeserta") { dlPeserta(); return; }
    if (act === "dlRekod") { dlRekod(a); return; }
    if (act === "dlSatu") { dlSatu(); return; }
    if (act === "dlKajian") { dlKajian(); return; }
    if (act === "reloadKajian") { st.kajianK = null; loadKajian(); render(); }
    if (act === "fclear") { FKEYS.forEach(k => st.f[k] = ""); applyFilter(); }
  });
  document.addEventListener("toggle", e => { if (e.target.id === "fbar") st.fOpen = e.target.open; }, true);
  function applyFilter() {
    API.LS.set(K_FILTER, st.f);
    if (st.view === "summary") { loadSummary(); render(); } else if (st.view === "kajian") { loadKajian(); render(); } else render();
  }
  document.addEventListener("change", e => {
    const k = e.target.dataset && e.target.dataset.fk;
    if (!k) return;
    st.f[k] = e.target.value;
    FKEYS.slice(FKEYS.indexOf(k) + 1).forEach(x => st.f[x] = "");
    applyFilter();
  });
  document.addEventListener("input", e => {
    if (e.target.id === "fq") { st.q = e.target.value; const b = $("#ulist"); if (b) b.innerHTML = rowsHTML(); const c = $("#ucards"); if (c) c.innerHTML = cardsHTML(); }
  });
  /* ---------- mula ---------- */
  (async function init() {
    app.innerHTML = loading("Menyemak akaun…");
    try {
      const d = await API.call("getMe");
      API.setUser(d.user); st.me = d.user; API.setSheetUrl(d.sheetUrl);
      if (d.user.role !== "fisio") { st.forbidden = true; render(); return; }
    } catch (err) {
      if (handleAuth(err)) return;
      if (!st.me || st.me.role !== "fisio") { app.innerHTML = `<section class="screen">${errBox(err.message, "reload")}</section>`; app.querySelector("[data-act=reload]").onclick = () => location.reload(); return; }
    }
    const url = API.sheetUrl();
    if (url) { const l = $("#sheetLink"); l.href = url; l.hidden = false; }
    onRoute();
  })();
})();
