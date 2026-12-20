# Sotuvchilarni ulash

## Tayyorgarlik

- Mavjud bazada avval jadvallar va zaxira nusxasini tekshiring. Yangi baza uchun db/telegram.sql, db/studio.sql va db/sellers.sql shu tartibda bajariladi. Oldingi bosqichlarni bajargan bo‘lsangiz, db/sellers.sql ni qo‘llang.
- Serverda DATABASE_URL bo‘lishi kerak. Ulanish jadval egasi yoki tegishli server roli bilan amalga oshiriladi. Brauzerga baza kalitlarini yubormang.
- Sinov suhbati ulanishsiz ham ishlaydi. U joriy matnlarni ko‘rsatadi. Tashqi xizmatlarga xabar jo‘natmaydi. Jonli ishlatish uchun har bir brend va platformada alohida saqlab yoqing. Sinovga yozilgan xabarlar CRMga saqlanmaydi.

## Telegram

1. APP_URL yoki SMM_ORIGIN ga saytning ochiq HTTPS manzilini kiriting. Vercel loyihasida VERCEL_PROJECT_PRODUCTION_URL zaxira sifatida ishlatiladi. BOT_ENCRYPTION_KEY uchun oldingi Telegram sozlamasini saqlang.
2. Telegram studiyasida javob matnlarini kiriting. Yangi bot uchun BotFather tokenini saytning himoyalangan maydoniga kiriting. Birinchi ulashda maydon bo‘sh qolsa, faol kanal boti tanlanadi. Har brendga bitta bot. Alohida bot ishlating. Ulanish getUpdates orqali xabar olishni to‘xtatadi. Boshqa URL dagi webhook almashtirilmaydi.
3. Avtojavobni yoqing. Dastur getMe va getWebhookInfo ni tekshiradi, keyin setWebhook orqali /api/telegram/webhook ni ulaydi. Bot nomini bosib shaxsiy chatda /start va narx bilan sinang. Telegram guruh, kanal va boshqa bot xabarlariga javob yo‘q.
4. O‘chirish tugmasi kiruvchi xabarlarni qayta ishlashni to‘xtatadi. Webhook ro‘yxatda qoladi. Botni boshqa xizmatga o‘tkazishda webhookni alohida almashtiring.

## Instagram

docs/studio.md dagi Instagram Login va IG_* sozlamalarini bajaring. Meta ilovasi va tanlangan professional hisob uchun messages hamda comments hodisalarini ulang. Direct uchun avtomatik javob boshlanishida o‘chiq. Yoqilganda yangi matnlarga tayyor javoblar beriladi. Ommaviy izohlarda va o‘chirilgan rejimda operator tasdig‘i saqlanadi. Shablonlar uchun AI limiti sarflanmaydi.

## Xatoni ajratish

- Sinov javobi bor, lekin yangi xabar kelmasa, hosting jurnallarida tegishli webhook uchun POST so‘rovini tekshiring. 403 tasdiqlash qiymatlari yoki imzoni tekshirish zarurligini bildiradi. 500 da baza migratsiyasi va ulanishini tekshiring.
- Xabar bor, lekin javob yuborilmasa, avtojavob holati, bot ruxsatlari va Meta tokenining amal qilishini tekshiring. Yuborish noaniq bo‘lsa, qayta yuborishdan oldin platformaning o‘zida tekshiring. Xabarlar va javoblar shaxsiy ma’lumot bo‘lishi mumkin. Ularni saqlash muddatini belgilang.
- Hisob egasi smm-owner cookie orqali aniqlanadi. Boshqa qurilmada boshqa ish maydoni ochilishi mumkin.

## Sinov

Node.js 24 bilan loyiha ildizida pnpm test va pnpm build ni bajaring. Integratsiya sinovi uchun asosiy bog‘liqliklar o‘rnatilgach, npm install --prefix tests/integration --package-lock=false va node tests/integration/sellers.mjs ni bajaring. U 127.0.0.1 da 55436 portidan, vaqtinchalik PGlite bazasidan va Telegram hamda Meta uchun soxta javoblardan foydalanadi.
