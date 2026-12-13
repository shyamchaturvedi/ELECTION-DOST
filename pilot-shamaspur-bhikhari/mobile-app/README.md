# Shamaspur Bhikhari — Expo Mobile App (Play Store + App Store)
Stack: **Expo (React Native) + TypeScript** — Admin/Agency web panels ke saath ek hi language.
UI: Hindi pehle, bade button. Offline-first survey (AsyncStorage), net aate hi sync.

## Chalane ke liye
```bash
npm install
npx expo start        # phir phone me Expo Go se QR scan karo (test ke liye)
```
> Upar wala tarika sirf test ke liye hai. Store par daalne ke liye neeche EAS Build hoga.

## File structure
| File | Kaam |
|---|---|
| `App.tsx` | Survey screen (Hindi form, validation, stats) |
| `src/config.ts` | Shamaspur Bhikhari GP config (61937, Shamsabad) |
| `src/types.ts` | Survey types + problem list |
| `src/storage.ts` | Offline save + backend sync (API_BASE_URL milte hi) |
| `app.json` | App naam, package `com.chunavsetu.shamaspurbhikhari`, iOS bundle id |
| `eas.json` | Build profiles: development / preview (APK) / production (AAB + iOS) |

## Store par live karne ke kadam
1. Google Play Console account ($25 one-time) + Apple Developer ($99/saal) — **abhi banao**, chunav ke time nahi
2. `assets/` me icon.png (1024x1024), adaptive-icon, splash-icon lagao (abhi placeholder path hai)
3. `npm i -g eas-cli && eas login && eas init` — `app.json` me projectId bhar jayega
4. `eas build --platform android --profile production` (AAB) → Play Console upload
5. `eas build --platform ios --profile production` → App Store Connect upload
6. Dono store par: Privacy Policy link, Data Safety form, account-delete — ye zaroori hai warna reject hoga
7. **OTA update:** `eas update` se chhota fix bina store review ke phone par jayega (chunav time ki sabse badi taakat)

## Abhi baki (backend judte hi)
- `EXPO_PUBLIC_API_URL` env me backend URL (API_BASE_URL) — abhi offline demo mode
- Login (karyakarta mobile OTP) — backend ke saath ayega
- Photo proof (ghar gaya photo) — camera permission ke saath Phase 2
- Push notification (sabha reminder) — Expo Push service judte hi

## Dhyaan do
- Bina consent tick ke survey save nahi hota (code me check hai)
- Mobile validation: 10 ank, 6-9 se shuru
- Ek gaon = ek config. Roshnabad/Gorakhpur ke liye config badlega, code wahi rahega
