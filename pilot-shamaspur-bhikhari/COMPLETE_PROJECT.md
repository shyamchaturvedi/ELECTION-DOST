# COMPLETE PROJECT STATUS — Shamaspur Bhikhari Pilot (Plan ke hisaab se)
> Ummeedwar: Ganthe Tiwari | GP: Shamaspur Bhikhari (61937) + Roshnabad (61933), Farrukhabad
> Chalao: `node server/server.js` → http://localhost:8787 (App / Admin / Agency teeno)

## 16 Module — Kya taiyaar hai, kya API se live hoga
| # | Module | Abhi (local) | LIVE kab hoga |
|---|---|---|---|
| 1 | Command Center | 🟢 Admin+Agency dashboard asal data par | — |
| 2 | Content Factory / Poster | 🟢 Poster SVG download + Content Agent post | AI image API judte hi aur badhega |
| 3 | Post Scheduler (FB/Insta/WA) | 🧪 Post banao + simulated publish (accounts count ke saath) | Meta App Review ke baad |
| 4 | WhatsApp Automation | 🧪 Broadcast list (opt-in) + chatbot simulation | WhatsApp number approval ke baad |
| 5 | Comment/DM Reply | 🧪 Sentiment + draft (AUTO_SAFE / HUMAN_APPROVE) | Meta API ke baad |
| 6 | Rumor War Room | 🧪 Risk check + draft jawab + IT alert | Listening API ke baad |
| 7 | Sampark CRM | 🟢 Leads search (naam/mobile/problem) | — |
| 8 | Booth/Worker App | 🟢 Web survey app + Expo skeleton (offline) | Store build ke baad phones par |
| 9 | Election Day Mode | 🟢 Checklist + reminder templates + coverage | Voter list judte hi turnout live |
| 10 | Daily Report | 🟢 Report Agent (Admin panel me) | WhatsApp number se seedha neta ko |
| 11 | Ads Manager | 🧪 Campaign + daily cap + pause | Meta/Google chunav verification ke baad |
| 12 | Wallet/Top-up | 🧪 Demo balance + ledger | Razorpay judte hi asal UPI |
| 13 | Account Network | 🟢 Connect (consent ke saath) + publish count | Asal worker accounts judte hi bada hoga |
| 14 | AI Bots Fauj (19 agents) | 🟢 14 local-active chalte hain · 🧪 5 API-ready/simulation (Comment, WhatsApp, Ads, Rumor, Calling) — Agency Panel ⚙️ API Settings me key daalte hi READY-API ho jata hai | Meta/Google/Voice API + webhook subscribe se LIVE events aayenge |
| 15 | Jan Data / Voter Bank | 🟢 Survey + voter import (dedupe ke saath) | Voter list PDF milte hi import |
| 16 | Calling Bot (AI Voice) | 🧪 Script + queue (opt-in walo ki) | Voice API (Exotel/Twilio/MSG91) + number se |

## Sach ye hai (jhooth nahi bolenge)
- Bina Meta/WhatsApp/Google/voice API ke asal post, asal WhatsApp, asal ad, asal call **nahi** bhej sakte — koi bhi developer nahi bhej sakta, ye platform ke rule hain.
- Isiliye har aisi cheez **simulation mode** me asal logic (validation, dedupe, cap, consent) ke saath chalti hai. API milte hi wahi code live data par chalega, dobara likhna nahi padega.
- Demo data panel me "Demo Vyakti" naam se hai — asal survey shuru karne se pehle Agency Panel se "Demo Data Saaf Karo" dabana.

## 📱 WEB-FIRST DECISION (FINAL)
Sab kuch **React Web App** me hai — Play Store/App Store download ki jhanjhat nahi. Har panel **alag page apne layout ke saath** hai (ek page me tab nahi):
- `/react/agency` — **Agency Panel**: sidebar dashboard (Dashboard / AI Agents / Ground / 16 Module / Wallet & Team) — sab manage ek jagah
- `/react/candidate` — **Ummeedwar Panel**: pehle login/register screen, login ke baad sidebar dashboard (Dashboard / Mere Karyakarta / Tickets / Post & Poster / Mera Account)
- `/react/worker` — **Karyakarta App**: phone jaisa layout, neeche bottom menu (Survey / Entries), bina download browser me
- `/react/janta` — **Janta App**: public page (vaade dekho, shikayat bhejo, sampark haan do) — phone layout, login nahi chahiye
Expo skeleton (`mobile-app/`) optional future store version ke liye rakha hai, roz ka kaam web se chalega. PWA: Home Screen par add = app jaisa icon (manifest + service worker laga hai).

## Server routes (complete list)
Surveys/Stats/Tickets/Report/Content · Agents status/run/simulate (comment, whatsapp, rumor, call) ·
Ads simulation/campaigns · Booth readiness · Poster SVG · Posts + publish-simulated ·
Accounts connect · WhatsApp broadcast-simulated · Voters import · CRM leads · Workers ·
Calls queue · Election-day · Modules status · Wallet + ledger
