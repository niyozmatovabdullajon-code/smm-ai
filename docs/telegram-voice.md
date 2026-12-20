# SMMchi · Telegram va ovoz studiyasini ulash

## 1. Server

Node.js 24, pnpm va PostgreSQL bilan ishlating. Server o‘zgaruvchilarini hosting sozlamalariga kiriting. Kalitlarni repozitoriyga yoki `NEXT_PUBLIC_*` o‘zgaruvchilariga yozmang.

| O‘zgaruvchi | Vazifasi |
| --- | --- |
| `DATABASE_URL` | PostgreSQL ulanish satri. Ishchi muhitda TLS bilan ulaning. |
| `BOT_ENCRYPTION_KEY` | 32 tasodifiy baytning Base64 shakli. Bir marta `openssl rand -base64 32` bilan yarating va zaxiralang. Almashtirsangiz oldingi tokenlarni qayta ulash kerak. |
| `CRON_SECRET` | Rejalashtiruvchi va ilovadagi bir xil alohida tasodifiy kalit. |
| `SMM_ORIGIN` | Alohida rejalashtiruvchi uchun saytning HTTPS manzili. |
| `AI_GATEWAY_API_KEY` | Vercel AI Gateway uchun kalit yoki hostingdagi Gateway autentifikatsiyasi. |
| `AI_MODEL` | Ixtiyoriy. Standart model `google/gemini-3.5-flash`. Model audio kirishi va tuzilmali JSON javobni qo‘llashi kerak. |
| `AZURE_SPEECH_REGION`, `AZURE_SPEECH_KEY` | Azure Speech resursining mintaqasi va kaliti. Ovoz `uz-UZ-MadinaNeural`. |

`DATABASE_URL` ni terminal muhitiga o‘rnating. Avval bazaga migratsiyani qo‘llang, so‘ng ilovani ishga tushiring.

```sh
pnpm install --frozen-lockfile
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f db/telegram.sql
pnpm run typecheck
pnpm test
pnpm run build
pnpm start
```

## 2. Navbat

Alohida doimiy jarayonda `node scripts/telegram-worker.mjs` ni ishga tushiring. Hostingda daqiqalik cron mavjud bo‘lsa, shu jarayon o‘rniga har daqiqada `GET /api/cron/telegram` manziliga `Authorization: Bearer <CRON_SECRET>` sarlavhasini yuboring. Rejalashtiruvchisiz navbat o‘z-o‘zidan bajarilmaydi. Ilova ham, rejalashtiruvchi ham bir xil ishchi muhitga qarasin.

Vaqt Toshkent bo‘yicha kiritiladi va bazada `timestamptz` shaklida saqlanadi. Bir chaqiruvda 10 tagacha yetilgan ish olinadi. Yuborish tasdiqsiz qolsa, administrator kanalni tekshiradi. Tizim bunday postni takrorlamaydi. Server to‘xtab qolsa, besh daqiqadan so‘ng band qilingan limit bo‘shatiladi. Limit yetmagan yoki rad etilgan postni qayta tuzish kerak.

## 3. Telegram

1. BotFather orqali olingan botni kanalga administrator qiling. Post joylash huquqini bering. Sotuvchi uchun kanal yopiq bo‘lsin va bot a’zolarni taklif qila olsin.
2. Faol brendni tanlang. Telegram studiyasida bot tokeni hamda `@username` yoki `-100…` kanal ID’sini kiriting. Token serverda AES-256-GCM bilan shifrlanadi. Bot tokeni qatnashadigan tashqi so‘rov manzillarini monitoring va jurnallarda saqlamang.
3. Sinov kanalida avval bitta post yuboring. Telegram xabar raqamini va hisoblagichni tekshiring. So‘ng 2 daqiqadan keyinga rasm yoki so‘rovnoma belgilang va sahifa yopiq bo‘lganda ham kelishini tekshiring.
4. Sotuvchi bo‘limida 1 oylik, 3 oylik va cheksiz tariflarni so‘mda saqlang. To‘lovni alohida tekshirgach, mijozning raqamli Telegram ID’sini kiriting. Muddat shu paytdan boshlanadi. 24 soatlik taklifni faqat shu mijozga bering.
5. Mijoz ariza yuborgach, uning qatorida kirishni tasdiqlang. Ilova faqat ko‘rsatilgan ID so‘rovini qabul qiladi va havolani bekor qiladi. Boshqa administratorlar arizalarni Telegram ichidan alohida tasdiqlamasin. Obuna tugaganda ilova holatni ko‘rsatadi. A’zoni chiqarish va to‘lovni qabul qilish qo‘lda bajariladi.

## 4. Ovoz

Mikrofon uchun HTTPS yoki localhost kerak. Brauzer o‘qiy oladigan 3 daqiqagacha va 16 MB gacha audio tanlang. Nutq mono WAV shakliga o‘tkaziladi. AI Gateway transkripsiya va uchta formatni yaratadi. Tinglash tugmasi matnni Azure Speech xizmatiga yuboradi. Server MP3 qaytarsa tinglash va yuklash mumkin. Zaxira rejimida qurilmada o‘zbekcha ovoz bo‘lsa faqat tinglash mumkin.

## 5. Ishga tushirish chegaralari

- Hisoblar uchun login mavjud emas. Kanal va obunalarga kirish brauzerdagi bir yillik HttpOnly cookie hamda brend uyasiga bog‘langan. Cookie o‘chsa yoki boshqa qurilmaga o‘tilsa avvalgi yozuvlarga kirish yo‘qoladi. Navbatdagi ishlar esa davom etadi. Umumiy foydalanishga ochishdan oldin doimiy autentifikatsiya va tiklash jarayonini ulang.
- Boshlang‘ich balans 3 ta. Bitta brauzerning ikki brendi umumiy balansdan foydalanadi. Uch format yaratish, trend yoki test ssenariysi va har bir tasdiqlangan Telegram posti alohida 1 tadan sarflaydi. Admin panelidagi namunaviy limit tahriri PostgreSQL balansini to‘ldirmaydi.
- Alohida test bazasi va yopiq sinov kanalidan foydalaning. Xizmatlarda sarf chegaralarini sozlang. Ishchi muhitga haqiqiy mijoz ma’lumotlarini kiritishdan oldin saqlash va o‘chirish tartibini belgilang.
