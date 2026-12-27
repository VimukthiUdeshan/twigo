<div align="center">

# 🎄 Twigo

**A shared 3D Christmas tree that grows with every wish.**
Friends add ornaments, gifts, photos, voice notes and videos. On Christmas Day, Santa delivers a surprise.

![Three.js](https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Web Crypto](https://img.shields.io/badge/Web%20Crypto-AES--GCM-b11d2b?style=for-the-badge)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)
[![Live site](https://img.shields.io/badge/Live-twigo--app.netlify.app-brightgreen?style=for-the-badge)](https://twigo-app.netlify.app/)

</div>

---

## ✨ How it works

1. **Create** a tree. Pick a theme and a topper (star, angel or bow). No account needed.
2. **Share** the friend link. Keep your secret owner link safe; it can't be recovered.
3. **Friends contribute** an ornament or a gift box with a wish, then start trees of their own.
4. **On the 25th** wishes unlock, Santa rides in, and you can download a keepsake.

## 🌲 The tree grows

| Contributions | What appears |
|---|---|
| 1–8 | The sapling grows to full size |
| 4 · 8 · 13 | Garland, fairy lights, extra snow |
| 20 | The topper lights up |
| 21–30 | Railway: track, steam engine, carriages |
| 31–40 | Snowy village, station and candy-cane arch |
| 41+ | Wishes glow in the sky |

The angel topper builds up piece by piece, and up to three firework rockets unlock along the way.

## 🎁 Features

- Ornaments, plus gift boxes with a message, photo, voice note (30 s), video (10 s, record or choose) and a toy
- Secret Santa: one friend is picked at random, learns it on the 25th, and the owner isn't told who
- Four sky moods (dusk, night, northern lights, dawn), falling snow and five base styles
- Zoom, pinch, full screen, three carols, and hidden surprises to find
- Owner tools: list of all wishes, delete, and keepsake download

## 🔒 Privacy

- Names, wishes and media are **encrypted in the browser** (ECDH + AES-GCM). The server stores only ciphertext.
- The private key lives in the owner link's `#` fragment and is never sent to the server.
- The database releases nothing before the reveal date.
- Trees are **deleted automatically 14 days after the reveal**.
- Each tree holds up to 200 contributions.

> Item types, colours and the tree owner's name are not encrypted.

## 🚀 Setup (free)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of [`schema.sql`](schema.sql) and run it.
3. Copy `config.example.js` to `config.js` and add your **Project URL** and **publishable key** (`sb_publishable_...`). Never use the secret key.
4. Deploy the folder on [Netlify](https://app.netlify.com), or any static host, and make the project **public**.

There's no build step: it's plain HTML and JavaScript, with Three.js loaded from a CDN.

## 🛠️ Project files

| File | Purpose |
|---|---|
| `index.html` | Page and styles |
| `app.js` | 3D scene, interactions, encryption and Supabase calls |
| `ui.js` | Colour and choice pickers |
| `config.js` | Your Supabase URL and key |
| `schema.sql` | Complete database setup |

## ⚠️ Known limits

- Low-poly 3D built in code, not photo-realistic models
- No bot protection, report button or terms page yet
- Videos are large, so many of them can fill Supabase's free database
- The Santa friend must open the tree on the same device they contributed from

## 🙏 Credits

[Three.js](https://threejs.org) · [Supabase](https://supabase.com) · Carols: "Jingle Bells", "We Wish You a Merry Christmas" and "Deck the Halls" (public domain)

Made with 🎅 and a lot of snow.
