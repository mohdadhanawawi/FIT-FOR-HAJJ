/* FIT FOR HAJJ — kandungan tab "Kajian & Soal Selidik"
   Sumber: Borang Persetujuan (BORANG PERSETUJUAN Malaysian pilgrims TH 2027.docx)
           PEMAT-P (Shoemaker, Wolf & Brach, 2013; AHRQ Publication No. 14-0002-EF) + terjemahan BM dwibahasa */
window.FFH_KAJIAN = {
  tajuk: "Development and Validation of an Exercise Education Package for Malaysian Pilgrims Undertaking the 1448H/2027 Hajj Pilgrimage",
  versiPersetujuan: "TH2027-v1",
  bahan: "Gambar dan video senaman dalam aplikasi FIT FOR HAJJ",

  // Pernyataan Borang Persetujuan (teks asal). Semua mesti ditanda.
  persetujuan: [
    "Saya telah diberi maklumat tentang penyelidikan di atas secara lisan dan bertulis dan saya telah membaca dan memahami segala maklumat yang diberikan dalam risalah ini.",
    "Saya telah diberikan masa yang secukupnya untuk mempertimbangkan penyertaan saya dalam penyelidikan ini dan telah diberi peluang untuk bertanyakan soalan dan semua persoalan saya telah dijawab dengan sempurna dan memuaskan.",
    "Saya juga faham bahawa penyertaan saya adalah secara sukarela dan pada bila-bila masa saya bebas menarik diri daripada penyelidikan ini tanpa harus memberi sebarang alasan dan ianya sama sekali tidak akan menjejaskan rawatan perubatan saya pada masa akan datang. Saya tidak mengambil bahagian dalam mana-mana penyelidikan lain pada masa ini. Saya juga memahami tentang risiko dan manfaat penyelidikan ini dan saya secara sukarela memberi persetujuan untuk menyertai penyelidikan ini di bawah syarat-syarat yang telah dinyatakan di atas. Saya faham saya harus mematuhi nasihat dan arahan yang berkaitan dengan penyertaan saya dalam penyelidikan ini daripada penyelidik.",
    "Saya faham bahawa kakitangan penyelidikan, pemantau dan juruaudit terlatih, pihak penaja atau gabungannya, dan pihak berkuasa kerajaan atau undang-undang, mempunyai akses langsung dan boleh menyemak laporan perubatan saya bagi memastikan penyelidikan ini dijalankan dengan betul dan data direkodkan dengan betul. Segala maklumat dan data peribadi akan dianggap sebagai SULIT.",
    "Saya akan menerima satu salinan ‘Risalah Maklumat Peserta dan Borang Persetujuan atau Keizinan Peserta’ yang telah lengkap dengan tarikh dan tandatangan untuk dibawa pulang ke rumah."
  ],
  // Pilihan pemberitahuan Ketua Jabatan/Penyelia: nilai disimpan -> ayat penuh
  ketuaJabatan: [
    { v: "Bersetuju", t: "Saya bersetuju untuk Ketua Jabatan/Penyelia saya diberitahu tentang penyertaan saya dalam penyelidikan ini." },
    { v: "Tidak bersetuju", t: "Saya tidak bersetuju untuk Ketua Jabatan/Penyelia saya diberitahu tentang penyertaan saya dalam penyelidikan ini." },
    { v: "Tidak berkenaan", t: "Tidak berkenaan: saya tidak bekerja / pesara." }
  ],

  // PEMAT-P: 24 item (nombor asal; item 13 & 14 hanya untuk bahan audiovisual). na = label "Tidak Berkenaan" jika dibenarkan.
  pemat: [
    { d: "U", topik: "Kandungan", items: [
      { n: 1, bm: "Bahan pendidikan menyatakan tujuannya dengan jelas.", en: "The material makes its purpose completely evident." },
      { n: 2, bm: "Bahan pendidikan tidak mengandungi maklumat atau kandungan yang mengalihkan perhatian daripada tujuan utamanya.", en: "The material does not include information or content that distracts from its purpose." }] },
    { d: "U", topik: "Pilihan perkataan & gaya", items: [
      { n: 3, bm: "Bahan pendidikan menggunakan bahasa yang lazim, mudah dan biasa digunakan dalam kehidupan seharian.", en: "The material uses common, everyday language." },
      { n: 4, bm: "Istilah perubatan hanya digunakan apabila diperlukan untuk memperkenalkan istilah tersebut kepada pembaca. Setiap istilah perubatan yang digunakan diberikan definisi atau penerangan.", en: "Medical terms are used only to familiarize audience with the terms. When used, medical terms are defined." },
      { n: 5, bm: "Bahan pendidikan menggunakan ayat aktif.", en: "The material uses the active voice." }] },
    { d: "U", topik: "Penggunaan nombor", items: [
      { n: 6, bm: "Nombor yang digunakan dalam bahan pendidikan dinyatakan dengan jelas dan mudah difahami.", en: "Numbers appearing in the material are clear and easy to understand.", na: "Tiada nombor" },
      { n: 7, bm: "Bahan pendidikan tidak menghendaki pengguna melakukan pengiraan.", en: "The material does not expect the user to perform calculations." }] },
    { d: "U", topik: "Organisasi", items: [
      { n: 8, bm: "Bahan pendidikan membahagikan maklumat kepada bahagian-bahagian pendek yang tersusun.", en: "The material breaks or “chunks” information into short sections.", na: "Bahan terlalu ringkas" },
      { n: 9, bm: "Setiap bahagian dalam bahan pendidikan mempunyai tajuk yang informatif.", en: "The material’s sections have informative headers.", na: "Bahan terlalu ringkas" },
      { n: 10, bm: "Bahan pendidikan menyampaikan maklumat mengikut urutan yang logik.", en: "The material presents information in a logical sequence." },
      { n: 11, bm: "Bahan pendidikan menyediakan rumusan atau ringkasan.", en: "The material provides a summary.", na: "Bahan terlalu ringkas" }] },
    { d: "U", topik: "Reka letak & reka bentuk", items: [
      { n: 12, bm: "Bahan pendidikan menggunakan petunjuk visual (contohnya anak panah, kotak, senarai berbulet, tulisan tebal, saiz fon lebih besar atau penyerlahan) untuk menarik perhatian kepada perkara penting.", en: "The material uses visual cues (e.g., arrows, boxes, bullets, bold, larger font, highlighting) to draw attention to key points.", na: "Video" }] },
    { d: "U", topik: "Penggunaan alat bantu visual", items: [
      { n: 15, bm: "Bahan pendidikan menggunakan alat bantu visual apabila dapat membantu meningkatkan kefahaman terhadap kandungan (contohnya ilustrasi saiz hidangan makanan yang sihat).", en: "The material uses visual aids whenever they could make content more easily understood (e.g., illustration of healthy portion size)." },
      { n: 16, bm: "Alat bantu visual dalam bahan pendidikan mengukuhkan pemahaman terhadap kandungan dan bukannya mengganggu tumpuan pembaca.", en: "The material’s visual aids reinforce rather than distract from the content.", na: "Tiada alat bantu visual" },
      { n: 17, bm: "Alat bantu visual dalam bahan pendidikan mempunyai tajuk atau kapsyen yang jelas.", en: "The material’s visual aids have clear titles or captions.", na: "Tiada alat bantu visual" },
      { n: 18, bm: "Bahan pendidikan menggunakan ilustrasi dan gambar foto yang jelas, kemas serta tidak mengandungi elemen yang mengganggu tumpuan.", en: "The material uses illustrations and photographs that are clear and uncluttered.", na: "Tiada alat bantu visual" },
      { n: 19, bm: "Bahan pendidikan menggunakan jadual ringkas dengan tajuk baris dan lajur yang pendek serta jelas.", en: "The material uses simple tables with short and clear row and column headings.", na: "Tiada jadual" }] },
    { d: "A", topik: "Kebolehgunaan tindakan", items: [
      { n: 20, bm: "Bahan pendidikan mengenal pasti dengan jelas sekurang-kurangnya satu tindakan yang boleh dilaksanakan oleh pengguna.", en: "The material clearly identifies at least one action the user can take." },
      { n: 21, bm: "Bahan pendidikan menyampaikan tindakan yang disarankan secara langsung kepada pengguna.", en: "The material addresses the user directly when describing actions." },
      { n: 22, bm: "Bahan pendidikan menghuraikan setiap tindakan kepada langkah-langkah yang jelas, khusus dan mudah dilaksanakan.", en: "The material breaks down any action into manageable, explicit steps." },
      { n: 23, bm: "Bahan pendidikan menyediakan alat bantu praktikal (contohnya perancang menu atau senarai semak) apabila alat tersebut dapat membantu pengguna melaksanakan tindakan yang disarankan.", en: "The material provides a tangible tool (e.g., menu planners, checklists) whenever it could help the user take action." },
      { n: 24, bm: "Bahan pendidikan menyediakan arahan atau contoh yang mudah difahami tentang cara melaksanakan pengiraan.", en: "The material provides simple instructions or examples of how to perform calculations.", na: "Tiada pengiraan" },
      { n: 25, bm: "Bahan pendidikan menerangkan cara menggunakan carta, graf, jadual atau rajah untuk melaksanakan tindakan yang disarankan.", en: "The material explains how to use the charts, graphs, tables, or diagrams to take actions.", na: "Tiada carta, graf, jadual atau rajah" },
      { n: 26, bm: "Bahan pendidikan menggunakan alat bantu visual apabila penggunaannya dapat memudahkan pengguna melaksanakan arahan yang diberikan.", en: "The material uses visual aids whenever they could make it easier to act on the instructions." }] }
  ],
  rujukan: "Shoemaker SJ, Wolf MS, Brach C. Patient Education Materials Assessment Tool for Printable Materials (PEMAT-P). Rockville, MD: Agency for Healthcare Research and Quality; 2013. AHRQ Publication No. 14-0002-EF.",
  notaTerjemahan: "Teks Bahasa Melayu ialah terjemahan akademik untuk kegunaan penyelidikan dan wajar melalui semakan linguistik, semakan pakar serta pengesahan silang budaya sebelum dianggap sebagai instrumen versi Bahasa Melayu yang telah disahkan."
};
(function (K) {
  // Senarai item rata + pengiraan skor PEMAT (sama dengan Code.gs)
K.items = K.pemat.flatMap(g => g.items.map(i => Object.assign({ d: g.d, topik: g.topik }, i)));
K.score = function (ans) {
  const s = { U: { pts: 0, max: 0 }, A: { pts: 0, max: 0 } };
  K.items.forEach(i => { const v = ans[i.n]; if (v === "1" || v === "0") { s[i.d].max++; if (v === "1") s[i.d].pts++; } });
  const pct = x => x.max ? Math.round(x.pts / x.max * 1000) / 10 : null;
  return { uPts: s.U.pts, uMax: s.U.max, uPct: pct(s.U), aPts: s.A.pts, aMax: s.A.max, aPct: pct(s.A) };
};
})(window.FFH_KAJIAN);
