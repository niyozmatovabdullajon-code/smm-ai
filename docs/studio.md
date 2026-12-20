# SMMchi 4-bosqich

## Ishga tushirish

1. Avval sinov muhitida bazadan zaxira nusxa oling. PostgreSQL uchun db/telegram.sql, keyin db/studio.sql faylini bajaring. Yangi kodni migratsiyadan keyin chiqaring. DATABASE_URL serverda jadval egasi huquqlari bilan ishlashi kerak. RLS yoqilgan. Supabase brauzeriga server kalitini bermang.
2. AI_MODEL va mavjud AI Gateway ulanishini sozlang. Model audio va strukturali javobni qo‘llashi kerak. AI subtitr uchun tanlangan klip ovozi serverga uzatiladi (8 MB gacha). Vaqt va matnni tekshiring. AI javobi va subtitr muvaffaqiyatli yaratilganda bittadan limit sarflanadi. Lokal montaj bepul.
3. ADMIN_PIN uchun 8–12 tasodifiy raqam tanlang. PAYMENT_INSTRUCTIONS foydalanuvchiga ko‘rinadigan to‘lov yo‘riqnomasi. Bu o‘zgaruvchi bo‘sh bo‘lsa, chek qabul qilinmaydi. Sirlarni NEXT_PUBLIC_ prefiksi bilan saqlamang.
4. pnpm install --frozen-lockfile, pnpm test, pnpm typecheck va pnpm build buyruqlarini bajaring. Meta uchun HTTPS manzil kerak.

## Instagram Login

- Professional hisob va ilovaga izohlar hamda xabarlarni boshqarish ruxsatlarini ulang. Meta panelida comments va messages hodisalarini tanlang va hisobni ilovaga obuna qiling.
- Callback manzili /api/instagram/webhook. IG_VERIFY_TOKEN paneldagi tasdiqlash qiymati bilan bir xil bo‘lsin. IG_APP_SECRET imzoni tekshiradi. IG_GRAPH_VERSION qiymatini ilova qo‘llaydigan vX.Y versiyaga moslang.
- Serverdagi IG_ACCOUNTS JSON ro‘yxati uchun quyidagi namunadagi qiymatlarni almashtiring. owner va brand Instagram bo‘limining ulash oynasida ko‘rinadi. Administrator tegishli brend egasini mustaqil tekshirishi kerak. Bitta Instagram hisobini faqat bitta ish maydoniga bog‘lang. Tokenlarni muddati tugashidan avval yangilang.

~~~json
[{"id":"INSTAGRAM_PROFESSIONAL_ID","owner":"OWNER_HASH","brand":0,"token":"ACCESS_TOKEN"}]
~~~

Direct xabari yoki izohdan mijoz yaratiladi. Direct uchun ism kelmasa raqamli ID ko‘rinadi. Kalit so‘zlar avtomatik ajratiladi. Operator AI javobini so‘raydi, tekshiradi va alohida tasdiqlaydi. Izoh javobi ommaviy. Noaniq jo‘natmalarni Instagram orqali tekshiring. Avtomatik qayta jo‘natish yo‘q. Operator oxirgi 100 xabarni ko‘radi.

## Obuna

Tariflar bo‘limida bitta kutilayotgan chek ruxsat etiladi. Admin bankdagi haqiqiy tushum va operatsiya ilgari hisoblanmaganini tekshiradi. Bir xil to‘lov uchun boshqa rasm yuborilishini dastur avtomatik aniqlamaydi. Tasdiqlash bir tranzaksiyada bir marta limit qo‘shadi. Yangi tarif darhol kuchga kiradi, muddat amaldagi tugash vaqti yoki bugundan bir oyga uzayadi. Muddat tugaganda Start ko‘rinadi, qolgan kreditlar saqlanadi. Avtomatik pul yechish va Click/Payme integratsiyasi yo‘q. Admin 15 daqiqalik sessiyada so‘rovlarni ko‘radi, limitni bittadan o‘zgartiradi va yetti kundan eski ko‘rilgan rasmlarni tozalaydi. Tarix saqlanadi.

Hozir hisob avvalgi smm-owner cookie fayliga bog‘langan. Brauzer almashsa yoki cookie o‘chsa kirish yo‘qoladi. Ommaviy pulli foydalanishdan oldin tiklanadigan akkaunt tizimi, bank solishtiruvi va ma’lumotlarni saqlash muddatlarini joriy qiling.

## Montajni tekshirish

Ikki qisqa video tanlang. Ijro chizig‘ida kesing, tartibini almashtiring, musiqa va subtitr qo‘shing. Saqlash va qayta ochishni tekshiring. Nusxa brend bo‘yicha shu brauzerning IndexedDB xotirasida qoladi. Eksportni ochiq oynada oxirigacha kuting va faylni yuklab oling. Format brauzerning MediaRecorder imkoniyatlariga bog‘liq. Uzoq videolar va 1080p ko‘p xotira talab qiladi. Subtitrlar tasvirga yoziladi va alohida SRT sifatida saqlanadi.
