"use strict";

const tanpaGerak = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ========== 1. MENU ========== */
const nav = document.querySelector(".nav");
const tombolMenu = document.getElementById("tombol-menu");

function aturMenu(buka) {
    nav.classList.toggle("buka", buka);
    tombolMenu.setAttribute("aria-expanded", buka);
    tombolMenu.textContent = buka ? "Tutup" : "Menu";
}
tombolMenu.addEventListener("click", () => aturMenu(!nav.classList.contains("buka")));
document.getElementById("menu").addEventListener("click", () => aturMenu(false));
addEventListener("keydown", (e) => {
    if (e.key === "Escape") aturMenu(false);
});

/* ========== 2. BENTUK PARTIKEL ==========
   Setiap bentuk adalah daftar titik [x, y, z] dengan nilai sekitar -1 sampai 1. */
const JUMLAH = innerWidth < 760 ? 1100 : 2400;

// Bintang segi delapan: dua persegi yang ditumpuk miring, berlapis ke dalam
function buatBintang() {
    const titik = [];
    for (let i = 0; i < JUMLAH; i++) {
        const lapis = i % 3;
        const r = 1.25 - lapis * 0.13;
        const awal = (i % 2) * (Math.PI / 4) + Math.floor(Math.random() * 4) * (Math.PI / 2);
        const akhir = awal + Math.PI / 2;
        const t = Math.random();
        titik.push([
            r * (Math.cos(awal) * (1 - t) + Math.cos(akhir) * t),
            r * (Math.sin(awal) * (1 - t) + Math.sin(akhir) * t),
            (lapis - 1) * 0.2,
        ]);
    }
    return titik;
}

// Gambar bentuk di kanvas tersembunyi, lalu ambil titik dari bagian yang berwarna
function buatDariGambar(gambar) {
    const s = 220;
    const k = document.createElement("canvas");
    k.width = k.height = s;
    const c = k.getContext("2d", { willReadFrequently: true });
    gambar(c, s);
    const data = c.getImageData(0, 0, s, s).data;
    const isi = [];
    for (let i = 0; i < s * s; i++) {
        if (data[i * 4 + 3] > 128) isi.push(i);
    }
    return Array.from({ length: JUMLAH }, () => {
        const p = isi[Math.floor(Math.random() * isi.length)];
        return [
            (((p % s) + Math.random()) / s) * 2.4 - 1.2,
            ((Math.floor(p / s) + Math.random()) / s) * 2.4 - 1.2,
            (Math.random() < 0.5 ? -1 : 1) * 0.13,
        ];
    });
}

function gambarKode(c, s) {
    c.lineWidth = s * 0.085;
    c.beginPath();
    c.moveTo(s * 0.3, s * 0.27); c.lineTo(s * 0.08, s * 0.5); c.lineTo(s * 0.3, s * 0.73);
    c.moveTo(s * 0.7, s * 0.27); c.lineTo(s * 0.92, s * 0.5); c.lineTo(s * 0.7, s * 0.73);
    c.moveTo(s * 0.58, s * 0.2); c.lineTo(s * 0.42, s * 0.8);
    c.stroke();
}

function gambarPiala(c, s) {
    c.lineWidth = s * 0.05;
    c.beginPath();
    c.moveTo(s * 0.28, s * 0.1); c.lineTo(s * 0.72, s * 0.1);
    c.bezierCurveTo(s * 0.72, s * 0.45, s * 0.62, s * 0.56, s * 0.5, s * 0.58);
    c.bezierCurveTo(s * 0.38, s * 0.56, s * 0.28, s * 0.45, s * 0.28, s * 0.1);
    c.fill();
    c.fillRect(s * 0.465, s * 0.56, s * 0.07, s * 0.2);
    c.fillRect(s * 0.36, s * 0.75, s * 0.28, s * 0.06);
    c.fillRect(s * 0.3, s * 0.82, s * 0.4, s * 0.08);
    c.beginPath(); c.arc(s * 0.27, s * 0.26, s * 0.11, Math.PI * 0.4, Math.PI * 1.65); c.stroke();
    c.beginPath(); c.arc(s * 0.73, s * 0.26, s * 0.11, Math.PI * 1.35, Math.PI * 0.6); c.stroke();
}

function gambarLogo(c, s) {
    const skala = (s * 0.94) / 200;
    c.translate(s * 0.03, (s - 113 * skala) / 2);
    c.scale(skala, skala);
    c.fill(new Path2D(document.getElementById("logo-af").getAttribute("d")));
}

const bentuk = {
    bintang: buatBintang(),
    kode: buatDariGambar(gambarKode),
    piala: buatDariGambar(gambarPiala),
    logo: buatDariGambar(gambarLogo),
};

/* ========== 3. ANIMASI PARTIKEL ========== */
const kanvas = document.getElementById("partikel");
const ctx = kanvas.getContext("2d");
const bagian = [...document.querySelectorAll("section[data-bentuk]")];
const partikel = Array.from({ length: JUMLAH }, () => ({
    x: (Math.random() - 0.5) * 5,
    y: (Math.random() - 0.5) * 5,
    z: (Math.random() - 0.5) * 3,
    laju: 0.035 + Math.random() * 0.05,
}));

let lebar, tinggi, aktif = bagian[0], tujuan = "bintang", jadwal = 0;
const kini = { x: 0, y: 0, r: 0, alfa: 0 };   // posisi, ukuran, dan kejelasan bentuk
const mouse = { x: 0, y: 0 };

// Letak bentuk di layar, supaya tidak menutupi tulisan
function letak() {
    const hp = lebar < 760;
    const id = aktif.id;
    if (id === "Beranda") {
        if (hp) {
            const f = document.querySelector(".foto").getBoundingClientRect();
            return { x: lebar / 2, y: f.top + f.height * 0.42, r: lebar * 0.42, alfa: 1 };
        }
        return { x: Math.min(lebar * 0.73, lebar / 2 + 330), y: tinggi * 0.52, r: Math.min(tinggi * 0.4, lebar * 0.27), alfa: 1 };
    }
    if (hp && id === "Project") {
        // Di HP, bentuk ditaruh di ruang kosong bawah tombol
        return { x: lebar * 0.5, y: aktif.getBoundingClientRect().bottom - lebar * 0.45, r: lebar * 0.36, alfa: 1 };
    }
    if (hp) return { x: lebar * 0.5, y: tinggi * 0.5, r: lebar * 0.4, alfa: 0.22 };
    if (id === "Tentangsaya" || id === "Project") return { x: lebar * 0.77, y: tinggi * 0.5, r: Math.min(tinggi * 0.32, lebar * 0.19), alfa: 1 };
    return { x: lebar * 0.5, y: tinggi * 0.5, r: tinggi * 0.4, alfa: 0.22 };
}

function gambar(waktu) {
    const target = letak();
    const halus = tanpaGerak ? 1 : 0.07;
    for (const k in kini) kini[k] += (target[k] - kini[k]) * halus;

    const putarY = tanpaGerak ? -0.25 : Math.sin(waktu / 2600) * 0.45 + mouse.x * 0.4;
    const putarX = tanpaGerak ? 0.1 : Math.cos(waktu / 3400) * 0.16 + mouse.y * 0.25;
    const putarZ = tujuan === "bintang" && !tanpaGerak ? waktu / 14000 : 0;
    const [sy, cy, sx, cx, sz, cz] = [Math.sin(putarY), Math.cos(putarY), Math.sin(putarX), Math.cos(putarX), Math.sin(putarZ), Math.cos(putarZ)];
    const daftar = bentuk[tujuan];

    ctx.clearRect(0, 0, lebar, tinggi);
    for (let i = 0; i < JUMLAH; i++) {
        const p = partikel[i];
        const [ax, ay, az] = daftar[i];
        const laju = tanpaGerak ? 1 : p.laju;
        p.x += (ax * cz - ay * sz - p.x) * laju;
        p.y += (ax * sz + ay * cz - p.y) * laju;
        p.z += (az - p.z) * laju;

        // Putar titik di ruang 3D, lalu proyeksikan ke layar
        const x = p.x * cy + p.z * sy;
        const z = p.z * cy - p.x * sy;
        const y = p.y * cx - z * sx;
        const dekat = 3 / (3 - (z * cx + p.y * sx));
        const besar = (i % 7 === 0 ? 3.4 : 2.2) * dekat;

        ctx.globalAlpha = Math.min(1, kini.alfa * (0.25 + dekat * 0.6));
        ctx.fillStyle = i % 4 === 0 ? "#ffffff" : "#dbff3d";
        ctx.fillRect(kini.x + x * kini.r * dekat, kini.y + y * kini.r * dekat, besar, besar);
    }
}

function putar(waktu) {
    gambar(waktu);
    jadwal = requestAnimationFrame(putar);
}

function ukur() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    lebar = innerWidth;
    tinggi = innerHeight;
    kanvas.width = lebar * dpr;
    kanvas.height = tinggi * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (tanpaGerak) gambar(0);
}

function pilihBentuk(nama) {
    tujuan = nama;
    document.querySelectorAll("[data-pilih]").forEach((t) => t.setAttribute("aria-pressed", t.dataset.pilih === nama));
    if (tanpaGerak) gambar(0);
}

/* ========== 4. SAAT HALAMAN DIGESER ========== */
function saatScroll() {
    nav.classList.toggle("turun", scrollY > 40);
    const tengah = innerHeight * 0.5;
    const baru = bagian.findLast((b) => b.getBoundingClientRect().top < tengah) || bagian[0];
    if (baru !== aktif) {
        aktif = baru;
        pilihBentuk(aktif.dataset.bentuk);
        document.querySelectorAll(".menu a").forEach((a) => a.classList.toggle("aktif", a.hash === "#" + aktif.id));
    } else if (tanpaGerak) {
        gambar(0);
    }
}

document.querySelectorAll("[data-pilih]").forEach((t) => t.addEventListener("click", () => pilihBentuk(t.dataset.pilih)));
addEventListener("scroll", saatScroll, { passive: true });
addEventListener("resize", ukur);
addEventListener("pointermove", (e) => {
    mouse.x = e.clientX / lebar - 0.5;
    mouse.y = e.clientY / tinggi - 0.5;
});

ukur();
Object.assign(kini, letak());
saatScroll();
if (!tanpaGerak) {
    jadwal = requestAnimationFrame(putar);
    // Berhenti saat tab tidak dilihat, supaya hemat baterai
    document.addEventListener("visibilitychange", () => {
        cancelAnimationFrame(jadwal);
        if (!document.hidden) jadwal = requestAnimationFrame(putar);
    });
}

/* ========== 5. POSTER MIRING MENGIKUTI KURSOR ========== */
if (!tanpaGerak && matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".poster").forEach((poster) => {
        const img = poster.querySelector("img");
        poster.addEventListener("pointermove", (e) => {
            const k = poster.getBoundingClientRect();
            img.style.setProperty("--ry", ((e.clientX - k.left) / k.width - 0.5) * 16 + "deg");
            img.style.setProperty("--rx", (0.5 - (e.clientY - k.top) / k.height) * 12 + "deg");
        });
        poster.addEventListener("pointerleave", () => {
            img.style.setProperty("--ry", "0deg");
            img.style.setProperty("--rx", "0deg");
        });
    });
}
