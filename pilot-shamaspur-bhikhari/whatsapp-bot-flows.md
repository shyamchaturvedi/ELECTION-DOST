# WhatsApp Bot — Shamaspur Bhikhari
Number par Meta WhatsApp Business API lagegi (approval pending). Text neeche taiyaar hai,
number milte hi yahi flow live hoga. Bot sirf "haan" (opt-in) walo ko message bhejega.

## Chatbot Menu (voter "Namaste" bhejega to)
```
Namaste 🙏 Main Ganthe Tiwari ki team se hoon, Shamaspur Bhikhari panchayat chunav.
Hamare vaade: RCC sadak, park, needy parivaro ki ladkiyon ki shaadi me ₹10,000 ki madad, sab zarooratmand parivaro ki madad.
Aapki kya madad kar sakte hain? Number dabaiye:

1️⃣ Sabha / baithak ki jaankari
2️⃣ Meri shikayat (sadak, paani, bijli, naali...)
3️⃣ Mera kaam / follow-up chahiye
4️⃣ Team se baat karni hai
```

## Flaws (har option ka jawab)
- **1 Sabha:** "Agli baithak: [din, samay, jagah]. Aane ke liye HAAN likh dein, hum yaad dila denge."
- **2 Shikayat:** "Apni problem 1 line me likh dein (ej. mohalla ke paas naali band hai)." → Ticket banega, number = ticket number WhatsApp par milega: "Aapki shikayat #123 darj ho gayi. Karyakarta jald sampark karega."
- **3 Follow-up:** "Pehle wali shikayat ka number bhej dein, sthiti batate hain."
- **4 Team se baat:** "Karyakarta aapko kuch der me call/WhatsApp karega. Kripya apna naam aur gaon-mohalla likh dein."

## Template Messages (Meta approval ke liye text taiyaar)
1. **Sabha Bulawa:** `Namaste {{name}} ji, Shamaspur Bhikhari me {{date}} ko {{time}} par baithak hai ({{place}}). Aap zaroor aaiye. — Ganthe Tiwari` (RCC sadak, park aur needy parivaro ki madad par baat hogi)
2. **Shikayat Update:** `Namaste {{name}} ji, aapki shikayat #{{ticket}} par kaam chal raha hai. Karyakarta {{worker}} aapko update dega.`
3. **Voting Reminder (chunav wale din subah):** `Namaste {{name}} ji, aaj voting hai. Apna vote zaroor dein. Booth: {{booth_info}}. Dhanyavaad 🙏`
4. **Dhanyavaad (vote ke baad):** `Vote dene ke liye dhanyavaad {{name}} ji. Photo bhej dein to Selfie Wall par lagayenge.`

## Rules
- Bina opt-in koi broadcast nahi
- "STOP" likhne wale ko dobara message nahi
- Bot ko pata nahi to jawab nahi banayega — karyakarta ko bula lega (Module 14 Level 3)
