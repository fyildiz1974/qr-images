let menuVerisi = { restoranAdi: "", aciklama: "", kategoriler: [], urunler: [] };
let seciliKategori = "Tümü";
let filtrelenmisListe = [];
let gosterilenAdet = 0;
let sonCizilenKategori = "";
const ILK_ADET = 10;
const ARTIS_ADET = 5;

function formatFiyat(deger) {
  const s = String(deger || "").trim();
  if (!s) return "";
  return s.includes("₺") ? s : s + " ₺";
}

function hexToRgba(hex, alpha) {
  const clean = (hex || "#0f172a").replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16) || 15;
  const g = parseInt(clean.substring(2, 4), 16) || 23;
  const b = parseInt(clean.substring(4, 6), 16) || 42;
  return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
}

function indirimOraniHesapla(normal, indirimli) {
  const n = parseFloat(String(normal).replace(/[^0-9.,]/g, "").replace(",", "."));
  const i = parseFloat(String(indirimli).replace(/[^0-9.,]/g, "").replace(",", "."));
  if (n > 0 && i > 0 && i < n) {
    const yuzde = Math.round(((n - i) / n) * 100);
    if (yuzde > 0) return "%" + yuzde + " İndirim";
  }
  return "Kampanya";
}

async function menuyuYukle() {
  try {
    const res = await fetch("menu.json?v=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("Menü okunamadı.");
    menuVerisi = await res.json();

    document.title = menuVerisi.restoranAdi || "Dijital Menü";
    document.getElementById("restoran-adi").textContent = menuVerisi.restoranAdi || "Menü";
    document.getElementById("restoran-aciklama").textContent = menuVerisi.aciklama || "";

    const logoEl = document.getElementById("restoran-logo");
    if (menuVerisi.logo && menuVerisi.logo.trim() !== "") {
      logoEl.src = menuVerisi.logo + "?v=" + Date.now();
      logoEl.style.display = "block";
    } else {
      logoEl.style.display = "none";
    }

    const headerEl = document.getElementById("hero-header");
    const renk = menuVerisi.bannerRenk || "#0f172a";
    const opaklik = menuVerisi.bannerOpaklik !== undefined ? Number(menuVerisi.bannerOpaklik) / 100 : 0.75;
    const rgba = hexToRgba(renk, opaklik);

    if (menuVerisi.bannerGorsel && menuVerisi.bannerGorsel.trim() !== "") {
      headerEl.style.backgroundImage = "linear-gradient(" + rgba + ", " + rgba + "), url('" + menuVerisi.bannerGorsel + "?v=" + Date.now() + "')";
    } else {
      headerEl.style.backgroundImage = "none";
      headerEl.style.backgroundColor = renk;
    }

    altBilgiOlustur();
    sekmeleriOlustur();
    filtreSifirlaVeCiz();
  } catch (err) {
    document.getElementById("menu-listesi").innerHTML =
      '<div class="empty-msg">Menü şu anda yüklenemiyor. Lütfen sayfayı yenileyin.</div>';
  }
}

function altBilgiOlustur() {
  const fEl = document.getElementById("isletme-footer");
  const d = menuVerisi;
  let html = "";
  let icerikVar = false;

  if ((d.wifiAd && d.wifiAd.trim() !== "") || (d.wifiSifre && d.wifiSifre.trim() !== "")) {
    icerikVar = true;
    html += '<div class="wifi-box"><div class="wifi-info">';
    if (d.wifiAd) html += '<strong>📶 Wi-Fi: ' + d.wifiAd + '</strong>';
    if (d.wifiSifre) html += '<span>Şifre: ' + d.wifiSifre + '</span>';
    html += '</div>';
    if (d.wifiSifre) {
      html += '<button class="btn-copy" id="btn-wifi-copy" onclick="wifiKopyala()">Şifreyi Kopyala</button>';
    }
    html += '</div>';
  }

  let butonlarHtml = "";
  if (d.telefon && d.telefon.trim() !== "") {
    butonlarHtml += '<a class="act-btn act-tel" href="tel:' + d.telefon.trim() + '">📞 Hemen Ara</a>';
  }
  if (d.whatsapp && d.whatsapp.trim() !== "") {
    const temizWa = d.whatsapp.replace(/[^0-9]/g, "");
    const waHost = ["wa", "me"].join(".");
    butonlarHtml += '<a class="act-btn act-wa" href="https://' + waHost + '/' + temizWa + '" target="_blank">💬 WhatsApp</a>';
  }
  if (d.instagram && d.instagram.trim() !== "") {
    let igUrl = d.instagram.trim();
    if (!igUrl.startsWith("http")) {
      const igHost = ["www", "instagram", "com"].join(".");
      igUrl = "https://" + igHost + "/" + igUrl.replace(/^@/, "");
    }
    butonlarHtml += '<a class="act-btn act-ig" href="' + igUrl + '" target="_blank">📸 Instagram</a>';
  }
  if (d.googleYorum && d.googleYorum.trim() !== "") {
    butonlarHtml += '<a class="act-btn act-star" href="' + d.googleYorum.trim() + '" target="_blank">⭐ Bizi Değerlendir</a>';
  }
  if (d.konumLink && d.konumLink.trim() !== "") {
    butonlarHtml += '<a class="act-btn act-map" href="' + d.konumLink.trim() + '" target="_blank">📍 Yol Tarifi</a>';
  }

  if (butonlarHtml !== "") {
    icerikVar = true;
    html += '<div class="action-links">' + butonlarHtml + '</div>';
  }

  let metaHtml = "";
  if (d.calismaSaatleri && d.calismaSaatleri.trim() !== "") {
    metaHtml += '<div>🕒 <strong>Çalışma Saatleri:</strong> ' + d.calismaSaatleri.trim() + '</div>';
  }
  if (d.adresNot && d.adresNot.trim() !== "") {
    metaHtml += '<div>📌 ' + d.adresNot.trim() + '</div>';
  }
  if (metaHtml !== "") {
    icerikVar = true;
    html += '<div class="footer-meta">' + metaHtml + '</div>';
  }

  if (icerikVar) {
    fEl.innerHTML = html;
    fEl.style.display = "block";
  } else {
    fEl.style.display = "none";
  }
}

function wifiKopyala() {
  const sifre = menuVerisi.wifiSifre || "";
  if (!sifre) return;
  navigator.clipboard.writeText(sifre).then(function () {
    const btn = document.getElementById("btn-wifi-copy");
    btn.textContent = "✓ Kopyalandı";
    btn.classList.add("copied");
    setTimeout(function () {
      btn.textContent = "Şifreyi Kopyala";
      btn.classList.remove("copied");
    }, 2500);
  });
}

function sekmeleriOlustur() {
  const tabsEl = document.getElementById("kategori-tabs");
  const tumKategoriler = ["Tümü"].concat(menuVerisi.kategoriler || []);
  tabsEl.innerHTML = "";

  tumKategoriler.forEach(function (kat) {
    const btn = document.createElement("button");
    btn.className = "tab-btn" + (kat === seciliKategori ? " active" : "");
    btn.textContent = kat;
    btn.onclick = function () {
      seciliKategori = kat;
      sekmeleriOlustur();
      filtreSifirlaVeCiz();
    };
    tabsEl.appendChild(btn);
  });
}

function filtreSifirlaVeCiz() {
  const aranan = document.getElementById("arama").value.toLowerCase().trim();
  const urunler = menuVerisi.urunler || [];
  const kategoriler = seciliKategori === "Tümü" ? (menuVerisi.kategoriler || []) : [seciliKategori];

  filtrelenmisListe = [];
  kategoriler.forEach(function (kat) {
    urunler.forEach(function (u) {
      if (u.kategori === kat) {
        const aramaUygun = !aranan ||
          (u.ad && u.ad.toLowerCase().includes(aranan)) ||
          (u.aciklama && u.aciklama.toLowerCase().includes(aranan));
        if (aramaUygun) filtrelenmisListe.push(u);
      }
    });
  });

  document.getElementById("menu-listesi").innerHTML = "";
  gosterilenAdet = 0;
  sonCizilenKategori = "";

  if (filtrelenmisListe.length === 0) {
    document.getElementById("menu-listesi").innerHTML = '<div class="empty-msg">Aramanıza uygun ürün bulunamadı.</div>';
    document.getElementById("scroll-sentinel").style.display = "none";
    return;
  }

  sonrakiPartiyiCiz(ILK_ADET);
}

function sonrakiPartiyiCiz(adet) {
  const listeEl = document.getElementById("menu-listesi");
  const hedef = Math.min(gosterilenAdet + adet, filtrelenmisListe.length);

  for (let i = gosterilenAdet; i < hedef; i++) {
    const u = filtrelenmisListe[i];

    if (u.kategori !== sonCizilenKategori) {
      sonCizilenKategori = u.kategori;
      const baslik = document.createElement("h2");
      baslik.className = "cat-title";
      baslik.textContent = u.kategori;
      listeEl.appendChild(baslik);
    }

    const gorselVar = u.gorsel && u.gorsel.trim() !== "";
    const tukendiMi = u.stokta === false;
    const indirimliMi = !tukendiMi && u.indirimliFiyat && String(u.indirimliFiyat).trim() !== "";
    const normalFiyat = formatFiyat(u.fiyat);
    const indirimliFiyat = formatFiyat(u.indirimliFiyat);
    const aktifFiyat = indirimliMi ? indirimliFiyat : normalFiyat;

    const card = document.createElement("div");
    card.className = "item-card" + (tukendiMi ? " out-of-stock" : "") + (!gorselVar ? " no-img" : "");

    const headerDiv = document.createElement("div");
    headerDiv.className = "item-header";

    const nameDiv = document.createElement("div");
    nameDiv.className = "item-name";
    nameDiv.textContent = u.ad;
    headerDiv.appendChild(nameDiv);

    const badgesDiv = document.createElement("div");
    badgesDiv.className = "badges";
    if (indirimliMi) {
      const promoSpan = document.createElement("span");
      promoSpan.className = "badge-promo";
      promoSpan.textContent = "🔥 " + indirimOraniHesapla(u.fiyat, u.indirimliFiyat);
      badgesDiv.appendChild(promoSpan);
    }
    if (tukendiMi) {
      const outSpan = document.createElement("span");
      outSpan.className = "badge-out";
      outSpan.textContent = "TÜKENDİ";
      badgesDiv.appendChild(outSpan);
    }
    if (badgesDiv.children.length > 0) {
      headerDiv.appendChild(badgesDiv);
    }
    card.appendChild(headerDiv);

    if (gorselVar) {
      const img = document.createElement("img");
      img.className = "item-img";
      img.src = u.gorsel;
      img.alt = u.ad;
      img.loading = "lazy";
      if (!tukendiMi) {
        img.onclick = function () {
          modalAc(u.gorsel, u.ad, aktifFiyat);
        };
      }
      card.appendChild(img);
    }

    if (u.aciklama && u.aciklama.trim() !== "") {
      const descDiv = document.createElement("div");
      descDiv.className = "item-desc";
      descDiv.textContent = u.aciklama;
      card.appendChild(descDiv);
    }

    const priceRow = document.createElement("div");
    priceRow.className = "price-row";
    if (indirimliMi) {
      const oldSpan = document.createElement("span");
      oldSpan.className = "old-price";
      oldSpan.textContent = normalFiyat;
      priceRow.appendChild(oldSpan);

      const newSpan = document.createElement("span");
      newSpan.className = "item-price promo-price";
newSpan.textContent = indirimliFiyat;
priceRow.appendChild(newSpan);
} else {
const priceSpan = document.createElement("span");
priceSpan.className = "item-price";
priceSpan.textContent = normalFiyat;
priceRow.appendChild(priceSpan);
}
card.appendChild(priceRow);
listeEl.appendChild(card);
}
gosterilenAdet = hedef;
const sentinel = document.getElementById("scroll-sentinel");
sentinel.style.display = gosterilenAdet < filtrelenmisListe.length ? "block" : "none";
}
const observer = new IntersectionObserver(function (entries) {
if (entries[0].isIntersecting && gosterilenAdet < filtrelenmisListe.length) {
sonrakiPartiyiCiz(ARTIS_ADET);
}
}, { rootMargin: "150px" });
observer.observe(document.getElementById("scroll-sentinel"));
function modalAc(src, ad, fiyat) {
document.getElementById("modal-img").src = src;
document.getElementById("modal-baslik").textContent = ad;
document.getElementById("modal-fiyat").textContent = fiyat;
document.getElementById("gorsel-modal").classList.add("open");
document.body.style.overflow = "hidden";
}
function modalKapat() {
document.getElementById("gorsel-modal").classList.remove("open");
document.getElementById("modal-img").src = "";
document.body.style.overflow = "";
}
document.addEventListener("keydown", function (e) {
if (e.key === "Escape") modalKapat();
});
menuyuYukle();
