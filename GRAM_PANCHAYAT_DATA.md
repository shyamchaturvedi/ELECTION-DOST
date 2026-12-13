# REAL GRAM PANCHAYAT DATA — Farrukhabad & Gorakhpur (UP)
> Verified from official sources. Software ki `gram_panchayat_master` table isi data se banegi.
> Note: Sarkari gintee source/date hisaab se thodi alag aati hai (Gram Sabha vs Gram Panchayat,
> merge/split ke baad ke updates). Isiliye har record ke saath source aur LGD code rakhenge.

---

## 1. FARRUKHABAD — 594 Gram Panchayat (Official NIC), 7 Block, 3 Tehsil

**Official source:** District Administration Farrukhabad (NIC) — `farrukhabad.nic.in/gram-panchayat-list-district-farrukhabad`
> "There are 594 Village Panchayats at Farrukhabad district."

| Tehsil | Block | LGD-codes file me GP (2023 snapshot) | LGD latest (25 Sep 2026)* |
|---|---|---|---|
| Farrukhabad (Sadar) | Barhpur | 59 | 59 |
| Farrukhabad (Sadar) | Kamalganj | 118 | 118 |
| Farrukhabad (Sadar) | Mohamdabad | 78 | 76 |
| Kaimganj | Kaimganj | 87 | 86 |
| Kaimganj | Nawabganj | 65 | 64 |
| Kaimganj | Shamsabad | 97 | 96 |
| Amritpur | Rajepur | 81 | 81 |
| **Kul** | **7 Block** | **585 naam (code ke saath file me)** | **580** |

\* LGD latest gintee BharatSurvey/LGD mirror (lgdirectory.gov.in, 25 Sep 2026) se hai.
UP Panchayat Raj department portal bhi Farrukhabad me **594** GP dikhata hai.
Fark ki wajah: kuch panchayaton ka merge/update — pilot se pehle latest LGD download se master refresh hoga.

**Block-wise official PDF list (NIC):**
- Barhpur: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112177.pdf
- Kamalganj: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112172.pdf
- Mohamdabad: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112160-1.pdf
- Kaimganj: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/20231121100.pdf
- Shamsabad: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112156.pdf
- Nawabganj: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112160.pdf
- Rajepur: https://cdn.s3waas.gov.in/s37a614fd06c325499f1680b9896beedeb/uploads/2023/11/2023112161.pdf

**File:** `data/farrukhabad_gram_panchayats_lgd_codes.csv` — 585 rows (gp_name, gp_code, block_name, block_code, district, state)

---

## 2. GORAKHPUR — 1354 Gram Panchayat (Official NIC), 20 Block, 7 Tehsil

**Official source:** District Administration Gorakhpur (NIC) — `gorakhpur.nic.in/gram-panchayat/`
> "District Gorakhpur is divided into 1354 Gram Panchayats." (page updated 21.09.2021)

**Asli naam-wali list NIC ke 20 block pages se nikali gayi — kul 1,352 naam mile:**

| Block | NIC list me GP (actual fetched) | Block | NIC list me GP |
|---|---|---|---|
| Pipraich | 69 | Bhathat | 65 |
| Gagaha | 76 | Brahmpur | 63 |
| Pali | 67 | Barhalganj | 69 |
| Belghat | 89 | Piprauli | 63 |
| Uruwa | 95 | Sardarnagar | 59 |
| Sahjanwa | 64 | Campierganj | 77 |
| Jangal Kaudia | 49 | Gola | 85 |
| Khorabar | 52 | Kauri Ram | 64 |
| Bansgaon | 71 | Khajni | 85 |
| Chargawan | 42 | Bharohiya | 48 |
| **Kul (20 block)** | | | **1,352 naam** |

Tehsil hisaab: Campierganj (Campierganj, Jangal Kaudia-aanshik) | Sadar (Jangal Kaudia, Chargawan, Bhathat, Khorabar, Pipraich) | Sahjanwa (Sahjanwa, Pali, Piprauli) | Khajni (Khajni, Belghat) | Chauri Chaura (Sardarnagar, Brahmpur) | Bansgaon (Bansgaon, Kauri Ram, Gagaha) | Gola (Gola, Barhalganj, Uruwa)

**Doosri gintee (kyun fark hai):**
- LGD latest (25 Sep 2026): **1,273 GP, 20 block** (naye merge ke baad ki gintee)
- UP Panchayat Raj portal: **1,294 GP**
- Matlab: NIC page purana hai (2021), LGD me kuch panchayat merge ho gayi hain. Pilot se pehle latest LGD se code-wise master final hoga.

**Files:**
- `data/gorakhpur_gram_panchayats_nic.csv` — **1,352 naam** (district, block, gp_name, revenue_villages, source_url) — NIC official block pages se
- `data/gorakhpur_gram_panchayats_lgd_codes_2023_partial.csv` — 1,093 naam LGD code ke saath (2023 snapshot, sirf 16 block — Pipraich, Chargawan, Jangal Kaudia, Bharohiya is purani file me nahi hain, isliye ye sirf code milane ke kaam aayegi, master list NIC wali hai)

---

## 3. Software me ye data kaise use hoga

```
gram_panchayat_master table:
  district_name | block_name | gp_name | gp_code (LGD) | source | verified_on | is_active
```
- Pilot panchayat chunne par usi gaon ki detail (block, GP code, revenue villages) is master se aayegi
- Voter list import karte samay har voter ko uski GP/block se joda jayega (booth-wise counting isi se hogi)
- Har saal/ election se pehle latest LGD download karke master refresh hoga — purana record inactive, naya active
- **Kul pilot area: Farrukhabad 594 + Gorakhpur 1,354 = ~1,948 gram panchayat ka real master data** (gaon-wise voter list baad me chunav hisaab se judta jayega)

---

## 4. PILOT SELECTION — Abhi Ke Liye Sirf Ye 2 (Farrukhabad, Shamsabad Block) ⭐
> User ne abhi sirf ye do naam chune hain — baaki sab baad me. Dono gaon Shamsabad block me hain,
> tehsil Kaimganj, jila Farrukhabad. File: `data/pilot_selected_roshnabad_shamaspur_bhikhari.csv`

| Gram Panchayat (sarkari naam) | GP LGD Code | Census 2011 Code | Area (ha) | Ghar (2011) | Aabadi (2011) | Literacy |
|---|---|---|---|---|---|---|
| **Roshnabad** | 61933 | 145938 | 366.20 | 587 | 3,185 (Purush 1,736 / Mahila 1,449) | 77.60% |
| **Shamaspur Bhikhari** *(Samaspur Bhikhari)* | 61937 | 145936 | 210.83 | 326 | 1,720 (Purush 949 / Mahila 771) | 78.28% |

- Source: NIC Farrukhabad Shamsabad GP list PDF — Sr.29 Roshnabad (61933), Sr.30 Shamaspur Bhikhari (61937); Block code 1102, District code 141 (LGD)
- Aabadi/ghar/literacy: Census 2011 (village codes 145938 / 145936). Ye 2011 ke aankde hain — aaj ki aabadi isse zyada hogi, voter list (latest electoral roll) se final voter count milega jab pilot shuru hoga
- Roshnabad PIN 209745 (post office Roshnabad SO)
- **Kul pilot aabadi (2011): ~4,905 log, 913 ghar** — 10-15 karyakarta aaram se cover kar lenge
