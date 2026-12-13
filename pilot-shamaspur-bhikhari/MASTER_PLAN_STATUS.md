# MASTER PLAN — Shuru Ho Gaya ⭐ (Shamaspur Bhikhari Pilot)
> Ummeedwar: **Ganthe Tiwari** | Gaon: Shamaspur Bhikhari (GP 61937) + Roshnabad (61933), Farrukhabad
> Vaade: RCC sadak · Park · Ladkiyon ki shaadi me ₹10,000 madad · Needy parivaro ki madad

## Teeno Panel — Status
| Panel | Kaun | Kahan | Status |
|---|---|---|---|
| **APP** | Karyakarta / Voter | `app/index.html` + Expo `mobile-app/` | ✅ Survey form chalta hai, server par save, offline Expo me bhi |
| **UMEEDWAR (Admin) Panel** | Ganthe Tiwari ki team | `app/admin.html` | ✅ Hisaab, AI report, auto tickets, ready post (Content Agent) |
| **AGENCY Panel** | Tum + team | `app/agency.html` | ✅ Saare client, wallet demo, team board, **AI Agents Run All button** |

## AI Agents — Kaun Chal Raha Hai (sach-sach)
| Agent | Status | Kaam |
|---|---|---|
| Ticket Agent | 🟢 CHAL RAHA | Survey aayi → shikayat ticket khud bana |
| Report Agent | 🟢 CHAL RAHA | Roz report text (Admin me live) |
| Content Agent | 🟢 CHAL RAHA | Vaado par WhatsApp/FB post taiyaar |
| Follow-up Agent | 🟢 CHAL RAHA | Sabha HAAN walo ki list |
| Insight Agent | 🟢 CHAL RAHA | Sabse badi problem gintee |
| Audit Agent | 🟢 CHAL RAHA | Har agent action ka record |
| Comment/DM Agent | 🧪 SIMULATION chal raha hai | Test: negative comment pakda + draft bana, positive ko AUTO_SAFE bola. LIVE Meta API se |
| WhatsApp Agent | 🧪 SIMULATION chal raha hai | Test: "sabha chahiye" → sabha jawab, "shaadi madad" → ₹10,000 wala jawab. LIVE number approval se |
| Ads Agent | 🧪 SIMULATION chal raha hai | Test: ₹10,000 ka plan = Meta ₹8,000 (80%) + Google ₹2,000, daily cap ₹333 |
| Rumor Agent | 🧪 SIMULATION chal raha hai | Test: "paisa kha liya, viral" → risk HIGH (3 shabd), draft jawab + IT alert |
| Calling Bot (AI Voice) | 🧪 SIMULATION chal gaya | Test: sabha bulawa call script + "haan" par confirm/callback ka rule. LIVE ke liye voice API (Exotel/Twilio/MSG91) + caller number + opt-in list chahiye (per-minute kharcha) |
| Booth Agent | 🟢 LOCAL ACTIVE | Coverage hisaab survey se (326 ghar me se hue aaj tak ka % + kitne worker chahiye) |

> **Live demo test report (sab bots test karke dekhe gaye):**
> Demo seed: 6 entries bhari (Shamaspur 4 + Roshnabad 2) → Ticket Agent ne 6 tickets banaye (T0001...) →
> Follow-up: 3 log sabha HAAN · Report bani Ganthe Tiwari ke naam se · Content/Ads/Rumor/Comment/WhatsApp/Booth simulation sab pass.
> Demo data abhi panel me "Demo Vyakti" naam se dikh raha hai — asal survey shuru karne se pehle Agency Panel se **"Demo Data Saaf Karo"** dabana.

## Chalane ka tarika
```
cd pilot-shamaspur-bhikhari
node server/server.js
→ http://localhost:8787 (App) · /admin.html (Ummeedwar) · /agency.html (Agency)
```

## Agla kaam (ground se) — chunav jaldi hai
1. Latest voter list (ECI download, booth-wise) → software me import — steps: `VOTER_LIST_GUIDE.md`
2. Karyakarta list (naam-mobile, unki haan ke saath) → survey team banao — form: `karyakarta_list_template.csv`
3. Ummeedwar photo + party/nishan + naam spelling confirm → poster print
4. WhatsApp Business number apply (Meta/BSP) → bot + broadcast live
5. Store accounts (Play $25 / Apple $99) → Expo app live + OTA updates
