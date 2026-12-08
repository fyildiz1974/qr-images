let cfg = { user: "", repo: "", token: "" };
let menuData = {
  restoranAdi: "",
  aciklama: "",
  logo: "",
  bannerGorsel: "",
  bannerRenk: "#0f172a",
  bannerOpaklik: 75,
  wifiAd: "",
  wifiSifre: "",
  telefon: "",
  whatsapp: "",
  instagram: "",
  googleYorum: "",
  konumLink: "",
  calismaSaatleri: "",
  adresNot: "",
  kategoriler: [],
  urunler: []
};
let menuSha = null;

function githubContentsUrl(dosyaYolu) {
  const host = ["api", "github", "com"].join(".");
  return "https://" + host + "/repos/" + cfg.user + "/" + cfg.repo + "/contents/" + dosyaYolu;
}

function uyari(metin, ok) {
  const el = document.getElementById("bildirim");
  el.textContent = metin;
  el.className = "msg " + (ok ? "ok" : "err");
  el.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

window.onload = function () {
  const kayitli = localStorage.getItem("qr_menu_cfg");
  if (kayitli) {
    cfg = JSON.parse(kayitli);
    document.getElementById("in-user").value = cfg.user;
    document.getElementById("in-repo").value = cfg.repo;
    document.getElementById("in-token").value = cfg.token;
    if (cfg.token) girisYap();
  }
};

function cikisYap() {
  localStorage.removeItem("qr_menu_cfg");
  location.reload();
}

async function girisYap() {
  cfg.user = document.getElementById("in-user").value.trim();
  cfg.repo = document.getElementById("in-repo").value.trim();
  cfg.token = document.getElementById("in-token").value.trim();
  if (!cfg.user || !cfg.repo || !cfg.token) return uyari("Lütfen tüm alanları doldurun.", false);

  uyari("Menü verileri GitHub'dan çekiliyor...", true);
  try {
    const apiUrl = githubContentsUrl("menu.json");
    const res = await fetch(apiUrl, {
      headers: { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json" }
    });
    if (!res.ok) return uyari("Giriş başarısız (" + res.status + "). Token veya depo adını kontrol edin.", false);

    const json = await res.json();
    menuSha = json.sha;
    const decoded = decodeURIComponent(escape(atob(json.content.replace(/\s/g, ""))));
    const parsed = JSON.parse(decoded);

    menuData = Object.assign({
      restoranAdi: "",
      aciklama: "",
      logo: "",
      bannerGorsel: "",
      bannerRenk: "#0f172a",
      bannerOpaklik: 75,
      wifiAd: "",
      wifiSifre: "",
      telefon: "",
      whatsapp: "",
      instagram: "",
      googleYorum: "",
      konumLink: "",
      calismaSaatleri: "",
      adresNot: "",
      kategoriler: [],
      urunler: []
    }, parsed);

    localStorage.setItem("qr_menu_cfg", JSON.stringify(cfg));
    document.getElementById("login-box").classList.add("hidden");
    document.getElementById("panel-box").classList.remove("hidden");
    document.getElementById("bildirim").classList.add("hidden");
    arayuzuCiz();
  } catch (e) {
    uyari("Bağlantı hatası: " + e.message, false);
  }
}

function arayuzuCiz() {
  document.getElementById("rest-ad").value = menuData.restoranAdi || "";
  document.getElementById("rest-aciklama").value = menuData.aciklama || "";
  document.getElementById("banner-renk").value = menuData.bannerRenk || "#0f172a";

  const opaklik = menuData.bannerOpaklik !== undefined ? menuData.bannerOpaklik : 75;
  document.getElementById("banner-opaklik").value = opaklik;
  document.getElementById("opaklik-deger").textContent = "%" + opaklik;

  document.getElementById("wifi-ad").value = menuData.wifiAd || "";
  document.getElementById("wifi-sifre").value = menuData.wifiSifre || "";
  document.getElementById("iletisim-tel").value = menuData.telefon || "";
  document.getElementById("iletisim-wa").value = menuData.whatsapp || "";
  document.getElementById("iletisim-ig").value = menuData.instagram || "";
  document.getElementById("iletisim-yorum").value = menuData.googleYorum || "";
  document.getElementById("iletisim-konum").value = menuData.konumLink || "";
  document.getElementById("iletisim-saat").value = menuData.calismaSaatleri || "";
  document.getElementById("iletisim-adres").value = menuData.adresNot || "";

  const logoPrev = document.getElementById("logo-onizleme");
  if (menuData.logo) {
    logoPrev.classList.remove("hidden");
    logoPrev.innerHTML = '<img src="' + menuData.logo + '" alt="Logo" /> <span>Mevcut Logo</span> <button type="button" class="btn-red" onclick="gorselKaldir(\'logo\')">Kaldır</button>';
  } else {
    logoPrev.classList.add("hidden");
    logoPrev.innerHTML = "";
  }

  const bannerPrev = document.getElementById("banner-onizleme");
  if (menuData.bannerGorsel) {
    bannerPrev.classList.remove("hidden");
    bannerPrev.innerHTML = '<img src="' + menuData.bannerGorsel + '" alt="Banner" /> <span>Mevcut Banner</span> <button type="button" class="btn-red" onclick="gorselKaldir(\'bannerGorsel\')">Kaldır</button>';
  } else {
    bannerPrev.classList.add("hidden");
    bannerPrev.innerHTML = "";
  }

  const katEl = document.getElementById("kat-listesi");
  const selEl = document.getElementById("u-kat");
  katEl.innerHTML = "";
  selEl.innerHTML = "";

  (menuData.kategoriler || []).forEach(function (kat, idx) {
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.innerHTML = kat + ' <span onclick="kategoriSil(' + idx + ')">×</span>';
    katEl.appendChild(chip);

    const opt = document.createElement("option");
    opt.value = kat;
    opt.textContent = kat;
    selEl.appendChild(opt);
  });

  const uList = document.getElementById("urun-listesi");
  uList.innerHTML = "";
  document.getElementById("urun-sayisi").textContent = (menuData.urunler || []).length;

  (menuData.urunler || []).forEach(function (u) {
    const row = document.createElement("div");
    row.className = "prod-row";
    const stokDurum = u.stokta === false ? " • ❌ Tükendi" : "";
    const fiyatMetni = u.indirimliFiyat ? (u.fiyat + " → " + u.indirimliFiyat + " 🔥") : u.fiyat;

    row.innerHTML =
      '<div class="prod-meta">' +
        '<div class="prod-title">' + u.ad + ' — ' + fiyatMetni + stokDurum + '</div>' +
        '<div class="prod-sub">' + u.kategori + (u.gorsel ? ' • 📷 Görselli' : '') + '</div>' +
      '</div>' +
      '<div class="prod-actions">' +
        '<button class="btn-gray" onclick="stokDegistir(' + u.id + ')">' + (u.stokta === false ? 'Stoka Al' : 'Tükendi Yap') + '</button>' +
        '<button onclick="urunDuzenle(' + u.id + ')" style="padding:6px 10px; font-size:0.8rem;">Düzenle</button>' +
        '<button class="btn-red" onclick="urunSil(' + u.id + ')">Sil</button>' +
      '</div>';
    uList.appendChild(row);
  });
}

async function githubDosyaSil(dosyaYolu) {
  if (!dosyaYolu || !dosyaYolu.startsWith("images/")) return;
  try {
    const apiUrl = githubContentsUrl(dosyaYolu);
    const headers = { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json", "Content-Type": "application/json" };
    const getRes = await fetch(apiUrl, { headers: headers });
    if (!getRes.ok) return;
    const info = await getRes.json();
    await fetch(apiUrl, {
      method: "DELETE",
      headers: headers,
      body: JSON.stringify({ message: "Eski gorsel silindi: " + dosyaYolu, sha: info.sha })
    });
  } catch (e) {
    // Sessizce geç
  }
}

async function gorselKaldir(alan) {
  const eskiYol = menuData[alan];
  menuData[alan] = "";
  arayuzuCiz();
  if (eskiYol) {
    uyari("Eski görsel depodan siliniyor...", true);
    await githubDosyaSil(eskiYol);
  }
  uyari("Görsel kaldırıldı ve depodan silindi. Kalıcı olması için Kaydet butonuna basın.", true);
}

function kategoriEkle() {
  const val = document.getElementById("yeni-kat").value.trim();
  if (!val) return;
  if (!menuData.kategoriler.includes(val)) menuData.kategoriler.push(val);
  document.getElementById("yeni-kat").value = "";
  arayuzuCiz();
}

function kategoriSil(idx) {
  if (!confirm("Bu kategoriyi silmek istediğinize emin misiniz?")) return;
  menuData.kategoriler.splice(idx, 1);
  arayuzuCiz();
}

function gorselKucultBase64(file, maxW) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        let w = img.width, h = img.height;
        if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function githubaDosyaYukle(file, maxW, onEk) {
  const b64 = await gorselKucultBase64(file, maxW);
  const dosyaAdi = "images/" + onEk + "_" + Date.now() + ".jpg";
  const apiUrl = githubContentsUrl(dosyaAdi);
  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers: { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json", "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Gorsel yuklendi: " + dosyaAdi, content: b64 })
  });
  if (!putRes.ok) throw new Error("Görsel yüklenemedi (" + putRes.status + ")");
  return dosyaAdi;
}

async function urunKaydet() {
  const ad = document.getElementById("u-ad").value.trim();
  const fiyat = document.getElementById("u-fiyat").value.trim();
  const indirimliFiyat = document.getElementById("u-indirimli").value.trim();
  const kategori = document.getElementById("u-kat").value;
  const aciklama = document.getElementById("u-aciklama").value.trim();
  const dosyaInput = document.getElementById("u-dosya");
  const editId = document.getElementById("edit-id").value;

  if (!ad || !fiyat || !kategori) return uyari("Ürün adı, kategori ve normal fiyat zorunludur.", false);
const eskiGorsel = document.getElementById("u-mevcut-gorsel").value;
let gorselYolu = eskiGorsel;
if (dosyaInput.files.length > 0) {
uyari("Yeni ürün görseli yükleniyor, lütfen bekleyin...", true);
try {
gorselYolu = await githubaDosyaYukle(dosyaInput.files[0], 800, "urun");
// Eski görsel varsa depodan otomatik sil
if (eskiGorsel && eskiGorsel !== gorselYolu) {
await githubDosyaSil(eskiGorsel);
}
} catch (err) {
return uyari("Görsel yükleme hatası: " + err.message, false);
}
}
if (editId) {
const idx = menuData.urunler.findIndex(function (x) { return x.id == editId; });
if (idx > -1) {
menuData.urunler[idx] = {
id: Number(editId),
kategori: kategori,
ad: ad,
aciklama: aciklama,
fiyat: fiyat,
indirimliFiyat: indirimliFiyat,
gorsel: gorselYolu,
stokta: menuData.urunler[idx].stokta !== false
};
}
} else {
menuData.urunler.push({
id: Date.now(),
kategori: kategori,
ad: ad,
aciklama: aciklama,
fiyat: fiyat,
indirimliFiyat: indirimliFiyat,
gorsel: gorselYolu,
stokta: true
});
}
formuSifirla();
arayuzuCiz();
uyari("Ürün güncellendi (eski görsel temizlendi). Canlıya almak için 'Tüm Değişiklikleri Canlı Menüye Kaydet' butonuna basın.", true);
}
function urunDuzenle(id) {
const u = menuData.urunler.find(function (x) { return x.id === id; });
if (!u) return;
document.getElementById("form-baslik").textContent = "Ürünü Düzenle";
document.getElementById("edit-id").value = u.id;
document.getElementById("u-kat").value = u.kategori;
document.getElementById("u-fiyat").value = u.fiyat;
document.getElementById("u-indirimli").value = u.indirimliFiyat || "";
document.getElementById("u-ad").value = u.ad;
document.getElementById("u-aciklama").value = u.aciklama || "";
document.getElementById("u-mevcut-gorsel").value = u.gorsel || "";
document.getElementById("btn-urun-kaydet").textContent = "Değişikliği Uygula";
document.getElementById("btn-iptal").classList.remove("hidden");
document.getElementById("form-baslik").scrollIntoView({ behavior: "smooth" });
}
function formuSifirla() {
document.getElementById("form-baslik").textContent = "4. Yeni Ürün Ekle";
document.getElementById("edit-id").value = "";
document.getElementById("u-ad").value = "";
document.getElementById("u-fiyat").value = "";
document.getElementById("u-indirimli").value = "";
document.getElementById("u-aciklama").value = "";
document.getElementById("u-dosya").value = "";
document.getElementById("u-mevcut-gorsel").value = "";
document.getElementById("btn-urun-kaydet").textContent = "Ürünü Listeye Ekle";
document.getElementById("btn-iptal").classList.add("hidden");
}
function stokDegistir(id) {
const u = menuData.urunler.find(function (x) { return x.id === id; });
if (u) u.stokta = u.stokta === false ? true : false;
arayuzuCiz();
}
async function urunSil(id) {
if (!confirm("Bu ürünü ve görselini silmek istediğinize emin misiniz?")) return;
const hedef = menuData.urunler.find(function (x) { return x.id === id; });
if (hedef && hedef.gorsel) {
uyari("Ürün görseli depodan siliniyor...", true);
await githubDosyaSil(hedef.gorsel);
}
menuData.urunler = menuData.urunler.filter(function (x) { return x.id !== id; });
arayuzuCiz();
uyari("Ürün ve görseli silindi. Kalıcı olması için Kaydet butonuna basın.", true);
}
async function kullanilmayanGorselleriTemizle() {
if (!confirm("Aktif menüde kullanılmayan tüm eski görseller GitHub deposundan kalıcı olarak silinecek. Onaylıyor musunuz?")) return;
uyari("Depodaki görseller taranıyor, lütfen bekleyin...", true);
try {
const aktifSet = new Set();
if (menuData.logo) aktifSet.add(menuData.logo);
if (menuData.bannerGorsel) aktifSet.add(menuData.bannerGorsel);
(menuData.urunler || []).forEach(function (u) {
if (u.gorsel) aktifSet.add(u.gorsel);
});
const listUrl = githubContentsUrl("images");
const headers = { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json", "Content-Type": "application/json" };
const res = await fetch(listUrl, { headers: headers });
if (!res.ok) return uyari("images klasörü okunamadı (" + res.status + ")", false);
const dosyalar = await res.json();
let silinenSayisi = 0;
for (let i = 0; i < dosyalar.length; i++) {
const f = dosyalar[i];
if (f.type === "file" && !aktifSet.has(f.path)) {
uyari("Temizleniyor: " + f.name + " (" + (silinenSayisi + 1) + ")...", true);
const delRes = await fetch(githubContentsUrl(f.path), {
method: "DELETE",
headers: headers,
body: JSON.stringify({ message: "Kullanilmayan gorsel temizlendi: " + f.name, sha: f.sha })
});
if (delRes.ok) silinenSayisi++;
}
}
if (silinenSayisi === 0) {
uyari("✨ Depo zaten temiz! Kullanılmayan dosya bulunamadı.", true);
} else {
uyari("🧹 Temizlik tamamlandı! Toplam " + silinenSayisi + " kullanılmayan eski görsel depodan silindi.", true);
}
} catch (e) {
uyari("Temizlik sırasında hata: " + e.message, false);
}
}
async function degisiklikleriYayinla() {
uyari("Görseller ve menü değişiklikleri kaydediliyor, lütfen bekleyin...", true);
try {
const logoDosya = document.getElementById("logo-dosya");
if (logoDosya.files.length > 0) {
const eskiLogo = menuData.logo;
menuData.logo = await githubaDosyaYukle(logoDosya.files[0], 400, "logo");
logoDosya.value = "";
if (eskiLogo && eskiLogo !== menuData.logo) await githubDosyaSil(eskiLogo);
}
const bannerDosya = document.getElementById("banner-dosya");
if (bannerDosya.files.length > 0) {
const eskiBanner = menuData.bannerGorsel;
menuData.bannerGorsel = await githubaDosyaYukle(bannerDosya.files[0], 1400, "banner");
bannerDosya.value = "";
if (eskiBanner && eskiBanner !== menuData.bannerGorsel) await githubDosyaSil(eskiBanner);
}
menuData.restoranAdi = document.getElementById("rest-ad").value.trim();
menuData.aciklama = document.getElementById("rest-aciklama").value.trim();
menuData.bannerRenk = document.getElementById("banner-renk").value;
menuData.bannerOpaklik = Number(document.getElementById("banner-opaklik").value);
menuData.wifiAd = document.getElementById("wifi-ad").value.trim();
menuData.wifiSifre = document.getElementById("wifi-sifre").value.trim();
menuData.telefon = document.getElementById("iletisim-tel").value.trim();
menuData.whatsapp = document.getElementById("iletisim-wa").value.trim();
menuData.instagram = document.getElementById("iletisim-ig").value.trim();
menuData.googleYorum = document.getElementById("iletisim-yorum").value.trim();
menuData.konumLink = document.getElementById("iletisim-konum").value.trim();
menuData.calismaSaatleri = document.getElementById("iletisim-saat").value.trim();
menuData.adresNot = document.getElementById("iletisim-adres").value.trim();
const apiUrl = githubContentsUrl("menu.json");
const jsonStr = JSON.stringify(menuData, null, 2);
const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
const res = await fetch(apiUrl, {
method: "PUT",
headers: { "Authorization": "token " + cfg.token, "Accept": "application/vnd.github.v3+json", "Content-Type": "application/json" },
body: JSON.stringify({ message: "Menu ve iletisim bilgileri guncellendi", content: b64, sha: menuSha })
});
if (!res.ok) return uyari("Kaydetme hatası (" + res.status + ")", false);
const resJson = await res.json();
menuSha = resJson.content.sha;
arayuzuCiz();
uyari("✅ Tüm değişiklikler canlı menüye başarıyla kaydedildi!", true);
} catch (e) {
uyari("Hata: " + e.message, false);
}
}
