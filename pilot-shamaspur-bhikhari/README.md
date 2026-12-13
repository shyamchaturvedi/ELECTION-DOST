# PILOT SOFTWARE — Shamaspur Bhikhari (Farrukhabad)
> Election jald hai, isliye pehla version isi ek gaon ke liye taiyaar hai.
> Baaki jile/baaki module iske baad isil par failayenge.

## Ye kya hai
Ek Gram Panchayat (Shamaspur Bhikhari, Shamsabad block, Farrukhabad) ke chunav ke liye
chhota lekin asal kaam karne wala setup:
- Karyakarta ghar-ghar survey form (mobile pe khulta hai, data phone me save hota hai, baad me server pe jayega)
- Shikayat ticket (naali, sadak, bijli, paani...)
- WhatsApp chatbot flow (voter "Namaste" bhejega to menu milega)
- Poster text (QR ke saath, survey form khulta hai)
- Database design (PostgreSQL) — jab backend banega to isi par chalega

## Files
| File | Kaam |
|---|---|
| `config.json` | Gaon ki asal jaankari (code, block, census aankde) |
| `survey-questions.json` | Karyakarta survey ke sawal (Hindi) |
| `whatsapp-bot-flows.md` | WhatsApp bot ki baat-cheet + Meta template text (approval ke liye) |
| `poster-text.md` | Poster par kya likha hoga |
| `mobile-app/` | **EXPO APP** (Play Store + App Store) — TypeScript, Hindi UI, offline survey. `npm install` karke `npx expo start` se test |
| `db/schema.sql` | Database tables |
| `app/index.html` | **APP (Karyakarta)** — survey form bharo, data save |
| `app/admin.html` | **ADMIN PANEL (Ummeedwar)** — hisaab, top problem, roz report, entries table |
| `app/agency.html` | **AGENCY PANEL (Tumhare liye)** — saare client, wallet top-up demo, team board |
> Teeno ek hi survey data (localStorage key `shamaspur_surveys_v1`) par chalte hain — ek static server (Live Server) par khologe to teeno sync dikhenge. Asal backend judte hi ye server database se chalega.

## Taiyaar hai ✅
- [x] Shamaspur Bhikhari GP master data (LGD 61937, Shamsabad block 1102)
- [x] Census 2011 aankde (326 ghar, 1,720 aabadi)
- [x] Survey form (app/index.html me chalta hai, data local save hota hai)
- [x] WhatsApp flow ke text (menu, templates, voting reminder)
- [x] Database design

## Abhi ground/Meta se aana baki hai ⏳ (ye hum khud nahi bana sakte)
- [ ] Latest voter list (ECI se booth-wise download — gaon ke har ghar ke naam isil se aayenge)
- [ ] Karyakartaon ke naam-mobile (unka apna form me jodenge)
- [ ] Ummeedwar ki jaankari (naam, photo, gaon ke mudde, manifesto/vaade)
- [ ] WhatsApp Business number approval (Meta/BSP se apply karna hoga)
- [ ] FB/Insta Business login (ummeedwar ka)
Ye 5 cheezein milte hi pilot live ho jayega. Inke bina software adhoora rahega isiliye jhootha data nahi dala gaya.

## Chalaiye kaise (ASAL SERVER — verified ✅)
Isi folder se chalao (Node chahiye, koi npm install nahi):
```
cd pilot-shamaspur-bhikhari
node server/server.js
```
Phir browser me: **http://localhost:8787** (App) · **/admin.html** · **/agency.html**
- Server chal raha ho to survey server par save hoga — saare phone/panel sync
- Server band ho to pages apne aap local (browser) mode me chalenge
- Test ho chuka hai: valid entry save, bina-consent reject, duplicate update, wallet top-up — sab sahi kaam karta hai
- Architecture aur production rasta: `ARCHITECTURE.md` dekho

## 3 Hissay — Pakka Structure ⭐
| Hissa | Kaun Use Karega | Kaam |
|---|---|---|
| **APP** | Karyakarta (phone) + Voter (QR se form) | Survey, shikayat, sabha jawab, photo proof |
| **ADMIN PANEL** | Ummeedwar / uski team | Sirf apne gaon ka hisaab, report, approve, broadcast |
| **AGENCY PANEL** | **Tum (agency owner) + tumhari team** | Saare client ek saath, wallet, team assignment, ads control |
