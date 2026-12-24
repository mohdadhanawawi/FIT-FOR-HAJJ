/* FIT FOR HAJJ — log masuk & daftar (log masuk dengan no. telefon sahaja) */
(function () {
  const { $, esc } = UI;
  const app = $("#app");
  const K_PHONE = "ffh_last_phone";
  const SLOT = window.FFH_LOKASI || [];

  // Sudah log masuk? terus ke app
  const tok = API.getToken(), me = API.getUser();
  if (tok && me) { location.replace(me.role === "fisio" ? "fisio.html" : "app.html"); return; }

  const params = new URLSearchParams(location.search);
  const st = {
    mode: "login",            // login | reg
    step: 1,                  // daftar: 1 maklumat diri, 2 lokasi & tarikh kursus
    phone: API.LS.get(K_PHONE, ""),
    reg: { nama: "", umur: "", jantina: "", telefon: "", negeri: "", bandar: "", lokasiKursus: "", tarikhKursus: "" },
    busy: false, msg: params.get("tamat") ? "Sesi anda telah tamat. Sila log masuk semula." : ""
  };

  const hero = `<div class="hero">
      <svg class="arch" viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="11" width="20" height="17" fill="currentColor"/><path d="M4 11 16 4l12 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>
      <div class="eyebrow" style="color:var(--gold)">Komponen Persediaan Kesihatan Fizikal</div>
      <h1>FIT FOR <span>HAJJ</span></h1>
      <p>Uji tahap kecergasan, ikut senaman harian, dan pantau kemajuan anda sebelum berangkat ke Tanah Suci.</p>
    </div>`;

  const cfgWarn = () => API.configured() ? "" : `<div class="warn"><span>⚠</span><span><b>Belum disambung:</b> WEB_APP_URL dalam <code>js/config.js</code> belum diisi. Rujuk README untuk langkah setup.</span></div>`;

  const BULAN = ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"];
  const HARI = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  const tLabel = iso => { const d = new Date(iso + "T00:00:00"); return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()} (${HARI[d.getDay()]})`; };
  const uniq = a => [...new Set(a)];

  function seg() {
    return `<div class="seg" role="group" aria-label="Pilih">
      <button type="button" data-mode="login" aria-pressed="${st.mode === "login"}">Log masuk</button>
      <button type="button" data-mode="reg" aria-pressed="${st.mode === "reg"}">Daftar baharu</button></div>`;
  }

  /* ---------- log masuk ---------- */
  function vLogin() {
    return `<div class="card form" id="loginCard">
      ${seg()}
      <div class="field"><label for="lg-tel">No. telefon</label>
        <input type="tel" id="lg-tel" inputmode="numeric" autocomplete="tel" placeholder="Contoh: 0123456789" value="${esc(st.phone)}">
        <span class="hint">Gunakan no. telefon yang anda daftarkan.</span></div>
      <p class="err" id="lg-err" role="alert" ${st.msg ? "" : "hidden"}>${esc(st.msg)}</p>
      <button class="btn block" id="lg-go" type="button">Masuk</button>
    </div>`;
  }

  /* ---------- daftar ---------- */
  function stepper() {
    return `<div class="stepper" aria-label="Langkah ${st.step} daripada 2"><span>Langkah ${st.step}/2</span><i class="on"></i><i class="${st.step >= 2 ? "on" : ""}"></i></div>`;
  }
  function opts(list, cur, ph, label = x => x) {
    return `<option value="">${esc(ph)}</option>` + list.map(v => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(label(v))}</option>`).join("");
  }
  function vReg() {
    const r = st.reg;
    if (st.step === 1) return `<form class="card form" id="regForm" novalidate>
      ${seg()}${stepper()}
      <h2 style="font-size:20px">Maklumat diri</h2>
      <div class="field"><label for="rg-nama">Nama penuh</label><input type="text" id="rg-nama" autocomplete="name" value="${esc(r.nama)}" placeholder="Seperti dalam kad pengenalan"></div>
      <div class="row2">
        <div class="field"><label for="rg-umur">Umur</label><div class="unitwrap"><input type="number" id="rg-umur" inputmode="numeric" min="10" max="110" value="${esc(r.umur)}" placeholder="0"><span class="u">tahun</span></div></div>
        <div class="field"><span class="lbl">Jantina</span><div class="seg" id="rg-j"><button type="button" data-j="L" aria-pressed="${r.jantina === "L"}">Lelaki</button><button type="button" data-j="P" aria-pressed="${r.jantina === "P"}">Perempuan</button></div></div>
      </div>
      <div class="field"><label for="rg-tel">No. telefon</label><input type="tel" id="rg-tel" inputmode="numeric" autocomplete="tel" value="${esc(r.telefon)}" placeholder="Contoh: 0123456789"><span class="hint">Nombor ini digunakan untuk log masuk.</span></div>
      <p class="err" id="rg-err" role="alert" hidden></p>
      <button class="btn block" type="submit">Seterusnya</button>
      ${cfgWarn()}
    </form>`;

    const negeri = uniq(SLOT.map(s => s.n));
    const bandar = r.negeri ? uniq(SLOT.filter(s => s.n === r.negeri).map(s => s.b)).sort() : [];
    const lokasi = r.bandar ? uniq(SLOT.filter(s => s.n === r.negeri && s.b === r.bandar).map(s => s.l)).sort() : [];
    const tarikh = r.lokasiKursus ? uniq(SLOT.filter(s => s.n === r.negeri && s.b === r.bandar && s.l === r.lokasiKursus).map(s => s.t)).sort() : [];
    return `<form class="card form" id="kursusForm" novalidate>
      ${seg()}${stepper()}
      <button class="back" type="button" data-act="regback">${UI.icon.back} Kembali</button>
      <h2 style="font-size:20px">Lokasi & tarikh Kursus Intensif Haji</h2>
      <p class="note" style="margin:0">Pilih tempat dan tarikh kursus yang anda hadiri.</p>
      <div class="field"><label for="rg-negeri">Negeri</label><select id="rg-negeri" data-k="negeri">${opts(negeri, r.negeri, "Pilih negeri")}</select></div>
      <div class="field"><label for="rg-bandar">Bandar</label><select id="rg-bandar" data-k="bandar" ${bandar.length ? "" : "disabled"}>${opts(bandar, r.bandar, r.negeri ? "Pilih bandar" : "Pilih negeri dahulu")}</select></div>
      <div class="field"><label for="rg-lokasi">Lokasi</label><select id="rg-lokasi" data-k="lokasiKursus" ${lokasi.length ? "" : "disabled"}>${opts(lokasi, r.lokasiKursus, r.bandar ? "Pilih lokasi" : "Pilih bandar dahulu")}</select></div>
      <div class="field"><label for="rg-tarikh">Tarikh</label><select id="rg-tarikh" data-k="tarikhKursus" ${tarikh.length ? "" : "disabled"}>${opts(tarikh, r.tarikhKursus, r.lokasiKursus ? "Pilih tarikh" : "Pilih lokasi dahulu", tLabel)}</select></div>
      <p class="err" id="rg-err" role="alert" ${st.msg ? "" : "hidden"}>${esc(st.msg)}</p>
      <button class="btn block" type="submit" id="rg-go">Daftar</button>
    </form>`;
  }

  function render() {
    app.innerHTML = `<section class="screen">${hero}${st.mode === "login" ? vLogin() : vReg()}${st.mode === "login" ? cfgWarn() : ""}</section>`;
    if (st.mode !== "login") return;
    $("#lg-go").onclick = () => doLogin();
    const tel = $("#lg-tel");
    tel.addEventListener("keydown", e => { if (e.key === "Enter") doLogin(); });
    if (!tel.value) tel.focus();
  }

  function showErr(id, msg) { const e = $(id); e.textContent = msg; e.hidden = false; }

  async function doLogin() {
    if (st.busy) return;
    const telefon = $("#lg-tel").value.replace(/\D/g, "");
    if (telefon.length < 9) { showErr("#lg-err", "Sila isi no. telefon yang betul."); $("#lg-tel").focus(); return; }
    st.busy = true; st.phone = telefon;
    const btn = $("#lg-go"); btn.disabled = true; btn.innerHTML = `<span class="spinner sm"></span> Sedang log masuk…`;
    try {
      const d = await API.call("login", { telefon });
      API.LS.set(K_PHONE, telefon);
      API.setSession(d.token, d.user, d.sheetUrl);
      location.replace(d.user.role === "fisio" ? "fisio.html" : "app.html");
    } catch (err) {
      st.busy = false; btn.disabled = false; btn.textContent = "Masuk";
      showErr("#lg-err", err.message);
    }
  }

  async function doRegister() {
    if (st.busy) return;
    const r = st.reg;
    const miss = !r.negeri ? "negeri" : !r.bandar ? "bandar" : !r.lokasiKursus ? "lokasi" : !r.tarikhKursus ? "tarikh" : null;
    if (miss) { showErr("#rg-err", `Sila pilih ${miss} kursus.`); return; }
    st.busy = true;
    const btn = $("#rg-go"); btn.disabled = true; btn.innerHTML = `<span class="spinner sm"></span> Sedang mendaftar…`;
    try {
      const d = await API.call("register", Object.assign({}, r));
      API.LS.set(K_PHONE, r.telefon);
      API.setSession(d.token, d.user, d.sheetUrl);
      location.replace("app.html");
    } catch (err) {
      st.busy = false;
      // ralat maklumat diri (cth. telefon sudah didaftar) → balik ke langkah 1
      if (!/kursus/i.test(err.message)) st.step = 1;
      render(); showErr("#rg-err", err.message);
    }
  }

  app.addEventListener("click", e => {
    const m = e.target.closest("[data-mode]");
    if (m) { st.mode = m.dataset.mode; st.step = 1; st.msg = ""; render(); return; }
    const j = e.target.closest("#rg-j button");
    if (j) { st.reg.jantina = j.dataset.j; document.querySelectorAll("#rg-j button").forEach(b => b.setAttribute("aria-pressed", b === j)); return; }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    if (a.dataset.act === "regback") { st.step = 1; st.msg = ""; render(); }
  });

  // Dropdown berantai: Negeri → Bandar → Lokasi → Tarikh (pilihan tunggal dipilih automatik)
  app.addEventListener("change", e => {
    const k = e.target.dataset && e.target.dataset.k;
    if (!k) return;
    const r = st.reg, order = ["negeri", "bandar", "lokasiKursus", "tarikhKursus"];
    r[k] = e.target.value;
    order.slice(order.indexOf(k) + 1).forEach(x => r[x] = "");
    const pick = (key, list) => { const u = uniq(list); if (!r[key] && u.length === 1) r[key] = u[0]; };
    if (r.negeri) pick("bandar", SLOT.filter(s => s.n === r.negeri).map(s => s.b));
    if (r.bandar) pick("lokasiKursus", SLOT.filter(s => s.n === r.negeri && s.b === r.bandar).map(s => s.l));
    if (r.lokasiKursus) pick("tarikhKursus", SLOT.filter(s => s.n === r.negeri && s.b === r.bandar && s.l === r.lokasiKursus).map(s => s.t));
    st.msg = ""; render();
    const next = order.find(x => !r[x]);
    const el = next && $(`[data-k="${next}"]`); if (el) el.focus();
  });

  app.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "kursusForm") { doRegister(); return; }
    if (e.target.id !== "regForm") return;
    const r = st.reg;
    r.nama = $("#rg-nama").value.trim().replace(/\s+/g, " ");
    r.umur = $("#rg-umur").value.trim();
    const tel = $("#rg-tel").value.trim().replace(/\D/g, "").replace(/^60(?=\d{9,10}$)/, "0");
    r.telefon = $("#rg-tel").value.trim();
    const umur = Number(r.umur);
    let msg = "", focus = null;
    if (r.nama.length < 2) { msg = "Sila isi nama penuh anda."; focus = "#rg-nama"; }
    else if (!(umur >= 10 && umur <= 110) || !Number.isInteger(umur)) { msg = "Sila isi umur yang betul."; focus = "#rg-umur"; }
    else if (!r.jantina) msg = "Sila pilih jantina.";
    else if (!/^0\d{8,10}$/.test(tel)) { msg = "No. telefon tidak sah. Contoh: 0123456789"; focus = "#rg-tel"; }
    if (msg) { showErr("#rg-err", msg); if (focus) $(focus).focus(); return; }
    r.telefon = tel;
    st.step = 2; st.msg = ""; render();
  });

  render();
})();
