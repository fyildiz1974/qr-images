let cfg = { user: "", repo: "", token: "" };
let menuData = { restoranAdi: "", aciklama: "", kategoriler: [], urunler: [] };
let menuSha = null;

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
        const apiHost = ["api", "github", "com"].join(".");
        const apiUrl = "https://" + apiHost + "/repos/" + cfg.user + "/" + cfg.repo + "/contents/menu.json";
        const res = await fetch(apiUrl, {
            headers: {
                "Authorization": "token " + cfg.token,
                "Accept": "application/vnd.github.v3+json"
            }
        });
        if (!res.ok) return uyari("Giriş başarısız (" + res.status + "). Token veya depo adını kontrol edin.", false);

        const json = await res.json();
        menuSha = json.sha;
        const decoded = decodeURIComponent(escape(atob(json.content.replace(/\s/g, ""))));
        menuData = JSON.parse(decoded);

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
        const stokDurum = u.stokta === false ? " (Tükendi)" : "";
        row.innerHTML =
            '<div class="prod-meta">' +
            '<div class="prod-title">' + u.ad + ' — ' + u.fiyat + stokDurum + '</div>' +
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

function gorselKucultBase64(file) {
    return new Promise(function (resolve, reject) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = new Image();
            img.onload = function () {
                const maxW = 800;
                let w = img.width, h = img.height;
                if (w > maxW) {
                    h = Math.round(h * (maxW / w));
                    w = maxW;
                }
                const canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;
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

async function urunKaydet() {
    const ad = document.getElementById("u-ad").value.trim();
    const fiyat = document.getElementById("u-fiyat").value.trim();
    const kategori = document.getElementById("u-kat").value;
    const aciklama = document.getElementById("u-aciklama").value.trim();
    const dosyaInput = document.getElementById("u-dosya");
    const editId = document.getElementById("edit-id").value;

    if (!ad || !fiyat || !kategori) return uyari("Ürün adı, kategori ve fiyat zorunludur.", false);

    let gorselYolu = document.getElementById("u-mevcut-gorsel").value;

    if (dosyaInput.files.length > 0) {
        uyari("Ürün görseli yükleniyor, lütfen bekleyin...", true);
        try {
            const b64 = await gorselKucultBase64(dosyaInput.files[0]);
            const dosyaAdi = "images/urun_" + Date.now() + ".jpg";
            const apiHost = ["api", "github", "com"].join(".");
            const apiUrl = "https://" + apiHost + "/repos/" + cfg.user + "/" + cfg.repo + "/contents/" + dosyaAdi;
            const putRes = await fetch(apiUrl, {
                method: "PUT",
                headers: {
                    "Authorization": "token " + cfg.token,
                    "Accept": "application/vnd.github.v3+json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ message: "Urun gorseli eklendi: " + ad, content: b64 })
            });
            if (!putRes.ok) return uyari("Görsel yüklenemedi (" + putRes.status + ")", false);
            gorselYolu = dosyaAdi;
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
            gorsel: gorselYolu,
            stokta: true
        });
    }

    formuSifirla();
    arayuzuCiz();
    uyari("Ürün listeye eklendi. Canlıya almak için en alttaki 'Tüm Değişiklikleri Kaydet' butonuna basın.", true);
}

function urunDuzenle(id) {
    const u = menuData.urunler.find(function (x) { return x.id === id; });
    if (!u) return;
    document.getElementById("form-baslik").textContent = "Ürünü Düzenle";
    document.getElementById("edit-id").value = u.id;
    document.getElementById("u-kat").value = u.kategori;
    document.getElementById("u-fiyat").value = u.fiyat;
    document.getElementById("u-ad").value = u.ad;
    document.getElementById("u-aciklama").value = u.aciklama || "";
    document.getElementById("u-mevcut-gorsel").value = u.gorsel || "";
    document.getElementById("btn-urun-kaydet").textContent = "Değişikliği Uygula";
    document.getElementById("btn-iptal").classList.remove("hidden");
    document.getElementById("form-baslik").scrollIntoView({ behavior: "smooth" });
}

function formuSifirla() {
    document.getElementById("form-baslik").textContent = "3. Yeni Ürün Ekle";
    document.getElementById("edit-id").value = "";
    document.getElementById("u-ad").value = "";
    document.getElementById("u-fiyat").value = "";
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

function urunSil(id) {
    if (!confirm("Bu ürünü silmek istediğinize emin misiniz?")) return;
    menuData.urunler = menuData.urunler.filter(function (x) { return x.id !== id; });
    arayuzuCiz();
}

async function degisiklikleriYayinla() {
    menuData.restoranAdi = document.getElementById("rest-ad").value.trim();
    menuData.aciklama = document.getElementById("rest-aciklama").value.trim();

    uyari("Değişiklikler canlı menüye kaydediliyor...", true);
    try {
        const apiHost = ["api", "github", "com"].join(".");
        const apiUrl = "https://" + apiHost + "/repos/" + cfg.user + "/" + cfg.repo + "/contents/menu.json";
        const jsonStr = JSON.stringify(menuData, null, 2);
        const b64 = btoa(unescape(encodeURIComponent(jsonStr)));

        const res = await fetch(apiUrl, {
            method: "PUT",
            headers: {
                "Authorization": "token " + cfg.token,
                "Accept": "application/vnd.github.v3+json",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ message: "Menu guncellendi", content: b64, sha: menuSha })
        });
        if (!res.ok) return uyari("Kaydetme hatası (" + res.status + ")", false);
        const resJson = await res.json();
        menuSha = resJson.content.sha;
        uyari("✅ Menü başarıyla güncellendi! Değişiklikler yayında.", true);
    } catch (e) {
        uyari("Bağlantı hatası: " + e.message, false);
    }
}