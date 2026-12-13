# GROUND CHECKLIST — Shamaspur Bhikhari (Ganthe Tiwari)
> Software taiyaar hai. Ab ground par ye kram chalega — har step tick hota jayega.
>
> ✅ **STATUS (voter list import ho gayi):** Shamaspur Bhikhari ke **1,141 voter** software me jud gaye hain
> (Part 412: 472 + Part 410 Lalaur Junnardaran Majra Samaspur: 669 — ECI 2027 draft roll, qualifying date 01-01-2027).
> Files: `ground/voters_part412_shamaspur_bhikhari.csv`, `ground/voters_part410_shamaspur_bhikhari.csv`.
> Roshnabad gaon ke voter in 410-419 parts me nahi mile (Roshanabad wahan post office hai) — uska part alag se download hoga jab Roshnabad pilot shuru hoga.

## Day 1 — Kagaz taiyaar karo
- [x] **Voter list download:** voters.eci.gov.in → UP (S24) → Farrukhabad → Kaimganj AC → Shamaspur Bhikhari part PDF ✅ (Part 410 + 412, 1,141 voter import ho gaye)
      (steps: `VOTER_LIST_GUIDE.md`). Roshnabad ka part alag se.
- [ ] PDF ko Excel/CSV me badlo — header rakho: `name,house_no,epic`
      (template: `ground/voter_import_template.csv` dekho)
- [ ] CSV software me daalo: Agency Panel / API `POST /api/voters/import-csv` (gp 61937)
      → system khud duplicate hata dega, total voter count Admin me dikhega

## Day 1-2 — Team banao
- [ ] Har mohalle se 1-2 karyakarta chuno (kull ~7 karyakarta Shamaspur ke liye kaafi: 326 ghar ÷ 50 roz ≈ 7 din ek worker, ya 7 worker × 1 din)
- [ ] Karyakarta register bharo: naam, mobile, WhatsApp?, mohalla, HAAN (`ground/karyakarta_register_template.csv`)
- [ ] Har karyakarta ke phone me Survey App khol do (browser link ya Expo test build)
- [ ] 1 supervisor chuno — uska kaam: roz 10% gharo par check call

## Day 2-4 — Survey (ghar-ghar)
- [ ] Subah team ko us din ke ghar list do (voter list se mohalla hisaab se baanto)
- [ ] Har ghar: naam pehle se bhara milega, sirf **mobile + WhatsApp + sabse badi problem + meeting HAAN** bharna hai
- [ ] Shaam ko supervisor: kitne ghar hue, kitne number mile, galat entry hatao (Admin me delete button/API hai)
- [ ] Poster chipkao: chaupal, dukaan, panchayat bhawan — QR scan karke log khud bhi form bharenge

## Day 5 — Pehli report + sabha
- [ ] Admin Panel se roz report: kitne ghar, kitne number, sabse badi problem (sadak/paani/naali...)
- [ ] Sabse badi problem par pehla post (Content Agent se ready post milega)
- [ ] Sabha bulawa: WhatsApp simulation list + karyakarta ghar-ghar bolenge; HAAN walo ki list Follow-up Agent se milegi
- [ ] Sabha me khud wahi list dikhao — "326 ghar me se X gharo se baat hui, sabse badi problem ye hai"

## Roz ka hisaab (ek line)
`Aaj: __ ghar hue | __ naye number | sabse badi problem: ____ | kal ka target: __ ghar`
Ye line Admin Panel ki report me khud ban jayegi — neta ko wahi WhatsApp par jayegi.

## Dhyaan do
- Bina "haan" ke koi number save nahi — karyakarta ko pehle din hi samjha do
- Galat/nakli entry pakdi gayi to us karyakarta ki entry dobara check hogi
- Aadhaar kabhi mat lo, photo form ki sirf agar zaroori ho to loo
