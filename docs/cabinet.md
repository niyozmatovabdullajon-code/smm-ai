# Profil, hisobni tiklash va video belgisi

## Yangilash

1. Avvalgi smm_wallet saqlanadi. PostgreSQL sinov muhitida avval db/telegram.sql va db/studio.sql mavjudligini tekshiring. Yangi bazada shu tartibda bajaring. So‘ng db/cabinet.sql ni qo‘llang. Migratsiyani qayta bajarish mumkin. Server DATABASE_URL orqali jadval egasi yoki RLS uchun tegishli huquqli rol bilan ulanadi.
2. Serverga alohida RECOVERY_SECRET qo‘ying. Masalan, 32 tasodifiy baytni openssl rand -base64 32 orqali yarating. Qiymatni hostingning maxfiy sozlamasida va himoyalangan zaxirada saqlang. Kalit almashganda avvalgi telefon va PIN bilan kirish ishlamaydi. Kalitni brauzerga yoki Git’ga bermang.
3. HTTPS orqali yangi versiyani chiqaring. RECOVERY_SECRET bo‘lmasa, telefon orqali tiklash yopiq qoladi. Baza ishlamasa, brend joriy oynada ishlaydi va saqlashda ogohlantirish chiqadi.
4. Eski hisob egasi cookie hali shu brauzerda turganida Profil → Hisobni saqlash / Tiklash → Hisobni saqlash orqali +998 raqami va 4 xonali PINni ikki marta kiritadi. Yangi brauzerda Tiklashni tanlaydi. Avval telefon bog‘lanmagan va cookie yo‘qolgan hisobni telefon orqali topib bo‘lmaydi.

## Hisobning chegaralari

- Raqam kirish identifikatori. SMS bilan egalik tasdiqlanmaydi. PIN yoddan chiqsa, faqat telefon raqami asosida almashtirish imkoniyati yo‘q. Ommaviy pulli xizmat uchun telefon egaligini mustaqil tasdiqlashni ham qo‘shish tavsiya etiladi.
- PIN uchun scrypt, alohida tuz va server kaliti ishlatiladi. Tiklash jadvali telefonning kalitli xeshi va oxirgi to‘rt raqamini saqlaydi. Brenddagi aloqa raqami mustaqil maydon. Raqamga 15 daqiqada 5 va bir kunlik oynada 15 urinish chegarasi qo‘yilgan. To‘g‘ri kirish raqam hisoblagichlarini tozalaydi.
- Tiklash 365 kunlik alohida HttpOnly cookie beradi. Avvalgi hisobga qaytish bu qurilmaning tiklash sessiyasini yopadi. Asl smm-owner cookie saqlanadi. Hisoblar va balanslar qo‘shilmaydi. Cheklar, limitlar, tarif va ikkala brend sozlamalari avvalgi egaga bog‘langan.
- Kamera va video fayllari, IndexedDB montaj nusxalari qurilmada qoladi. Intro va outro uchun avvalgidek fayl nomlari saqlanadi. Montaj nusxalari tiklangan hisob uchun alohida saqlanadi.
- Logotip 2 MB gacha PNG, JPG yoki WebP bo‘lishi mumkin. Brauzer uni eng uzun tomoni 640 pikselgacha PNG ga o‘tkazadi. Nom va logotipni alohida yoqish mumkin. 0% belgini yashiradi. Avval saqlanmagan namunaviy brendlar videoga avtomatik qo‘yilmaydi.

## Tekshiruv

Node.js 24 da pnpm test, pnpm typecheck va pnpm build ni bajaring. docs/sellers.md dagi integratsiya testi endi kabinet migratsiyasi, ikki brend, boshqa qurilma va avvalgi hisobga qaytishni ham tekshiradi. Profil → Obuna va cheklar orqali chek tarixini solishtiring. Videoda logotipni turli format va o‘lchamlarda eksportdan so‘ng ham tekshiring.
