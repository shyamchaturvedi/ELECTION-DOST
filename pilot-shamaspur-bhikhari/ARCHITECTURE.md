# ARCHITECTURE — Senior Developer Notes (Shamaspur Bhikhari Pilot)
> Faisle maine khud liye hain taaki chunav se pehle system chale aur baad me bada ho sake.

## Abhi kya chalta hai (verified)
```
Node server (server/server.js) — bina npm package, `node server/server.js`
├─ GET  /              Survey App (app/index.html)
├─ GET  /admin.html    Admin Panel (ummeedwar)
├─ GET  /agency.html   Agency Panel (owner + team)
├─ POST /api/surveys   Survey save (validation + dedupe: ek mobile = ek record)
├─ GET  /api/surveys   Entries list (gp=61937/61933)
├─ GET  /api/stats     Hisaab (total, opt-in, WhatsApp, cover %, top problem)
├─ GET  /api/wallet · POST /api/wallet/topup   (DEMO — asal Razorpay baad me)
└─ Expo App (mobile-app/) isi API par chalega: POST /surveys = sync endpoint
```
Test kiya gaya (2026-12): valid entry save ✓ · bina consent reject ✓ · duplicate mobile update hua, duplicate nahi bana ✓ · galat problem name reject ✓ · wallet top-up ₹5,000 ✓ · stats sahi ✓
Test ke baad test data saaf kar diya gaya hai.

## Senior faisle (kyun aise banaya)
1. **Pehle chalta hua server, baad me perfect stack.** Election sar par hai — NestJS/Postgres me 3 hafte khohne se behtar hai aaj chalne wala system jo kal migrate ho jaye. Routes ka contract (URL + JSON shape) wahi rahega, isiliye baad me backend badalna mehnga nahi padega.
2. **Server-side validation zaroor hai.** Browser/form par bharosa nahi: mobile format, consent, problem list, GP whitelist — sab server par dobara check. Galat data system me ghus hi nahi sakta.
3. **Dedupe mobile+GP par.** Gaon me ek hi number do baar aayega hi — system naya record nahi banayega, purana update karega. Hisaab hamesha saaf rahega.
4. **Offline-first mobile.** Gaon me net aata-jata hai. Expo app phone me save karega, net aate hi sync. Web fallback bhi wahi karta hai.
5. **Consent (haan) bina data nahi.** DPDP + Meta dono ki shart. Server bina consent ke record leta hi nahi.
6. **Ek GP = ek config.** Shamaspur/Roshnabad/Gorakhpur sirf config badlegi (`config.json` / `src/config.ts`), code dobara nahi likhna.

## Production ka rasta (chunav ke baad / behtar samay par)
```
Abhi:  server.js (JSON file) ── demo/pilot ke liye theek
Agla:  NestJS + PostgreSQL (docker-compose.yml ready) — schema: db/schema.sql
Baad:  Next.js (Admin/Agency web) + Expo (mobile) — teeno TypeScript, ek hi repo (monorepo)
```
- Webhook se Meta/Google events aayenge (comment, DM, ad report) → Redis queue → AI Bots (Module 14)
- WhatsApp: Meta Cloud API approved number lagte hi `whatsapp_bot_flows.md` ke templates live
- Razorpay webhook: top-up confirm hone par wallet balance badhega (abhi demo endpoint hai)

## Security note (asal deployment se pehle laazmi)
- Abhi server demo mode me hai (bina login). Live karne se pehle: karyakarta OTP login, role-based access (admin/agency alag), rate-limit, HTTPS, backup
- Mobile numbers ko database me access sirf senior roles ko milega; list export par audit log hoga
