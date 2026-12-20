# Telegram kanal boshqaruvi

## Joylashtirish

1. PostgreSQL zaxira nusxasini oling. Avvalgi db/telegram.sql, db/studio.sql, db/sellers.sql va db/cabinet.sql qo‘llangan bazada **yangi kodni chiqarishdan oldin** db/telegram-growth.sql faylini bajaring. RLS yoqilgan. DATABASE_URL serverdagi jadval egasiga yoki kerakli huquqlarga ega rolga tegishli bo‘lsin.
2. BOT_ENCRYPTION_KEY ni oldingi qiymatida saqlang. APP_URL yoki SMM_ORIGIN saytning ochiq HTTPS manziliga teng bo‘lsin. CRON_SECRET va GEMINI_API_KEY maxfiy server o‘zgaruvchilaridir. GEMINI_MODEL odatda gemini-3.5-flash. GenerateContent, PDF va strukturali JSON qo‘llanadigan model tanlang.
3. Rejalashtirish uchun SMM_ORIGIN va CRON_SECRET berilgan uzoq ishlaydigan jarayonda `node scripts/telegram-worker.mjs` ni ishga tushiring. Muqobil usul sifatida tashqi cron orqali GET /api/cron/telegram ga Authorization Bearer bilan murojaat qiling. Worker 10 soniyada tekshiradi. Post va test belgilangan vaqtdan keyingi birinchi tekshiruvda chiqadi. Cronning o‘zi ishga tushirilmasa, saytdan chiqilgach navbat siljimaydi.
4. Profil → Telegram kanalini ulash va boshqarish orqali kanal ID yoki @username va bot tokenini kiriting. Bot kanalga post yuborish huquqiga ega administrator bo‘lsin. Bir brenddagi kanallar bilimlar bazasi va sotuvchi botni bo‘lishadi. Xabarlar, statistika va test navbatlari kanallar bo‘yicha ajratiladi.

## Testlar va postlar

PDF yoki matn bevosita Google Gemini API ga yuboriladi. Maxfiy materialni yubormang. PDF 8 MB gacha, matn 90 000 belgigacha. Hostingdagi yuklash limiti pastroq bo‘lishi mumkin. 30 tadan ortiq testni oldindan bo‘lib yuklang. Model savolni tushirib qoldirishi yoki javobni noto‘g‘ri aniqlashi mumkin. Har bir savolni, ayniqsa javob harfini, tasdiqlashdan oldin tekshiring. Tahrirlar tasdiqlanguncha faqat ochiq oynada saqlanadi.

Bir kanalda bir vaqtning o‘zida bitta faol test seriyasi ishlaydi. Tasdiqda birinchi savol yuboriladi. Keyingi savol faqat oldingi quizning message_id qiymati tasdiqlanganda navbatga tushadi. Pauza yuborilishi boshlangan savolga ta’sir qilmaydi. Vaqti o‘tgan savollar birdaniga yuborilmaydi. Balans tugaganda yoki Telegram rad etsa, muammoni bartaraf etib davom ettiring. Natija noaniq bo‘lsa, kanaldagi oxirgi savolni tekshiring va kerakli qismdan yangi navbat boshlang. Takroriy yuborish avtomatik bajarilmaydi.

Gemini orqali muvaffaqiyatli test ajratish, post yoki tavsiya yaratish 1 limitdan sarflaydi. Har bir muvaffaqiyatli post yoki quiz 1 limit. Savolga tegishli yordamchi uzun matn alohida hisoblanmaydi. Kontent rejada sana bo‘sh qolsa yuborish hozir bajariladi. Rejalashtirish Toshkent vaqtida.

## Sotuv va reklama

Bilimlar bazasiga mijozlar uchun ochiq ma’lumot yozing. Sotuvchi panelidan Telegram botini yoqing. Alohida bot ishlating, webhook pollingni to‘xtatadi. Reklama CRM bo‘limida shaxsiy bildirishnoma havolasini yarating va o‘z Telegram hisobingizda Start bosing. Bir martalik havola 5 daqiqa amal qiladi, uni ulashmang. Bitta brendning yangi ulanishi oldingi bildirishnoma manzilini almashtiradi.

Kontent rejada reklama tugmasini belgilang. Xaridor havoladan Start bosganda mahsulot tavsifi yuboriladi va manba saqlanadi. To‘lov niyati aniqlansa, kabinetga hamda ulangan egaga xabar boradi. Bu to‘lov tasdig‘i emas. AI javoblar ixtiyoriy, savol va bilimlar Gemini xizmatiga yuboriladi. Muvaffaqiyatli mijoz AI javobi 1 limit. Bir shaxsning so‘nggi soatdagi dastlabki 10 xabari doirasida AI ishlaydi. Kalit yoki limit bo‘lmasa tayyor javoblar ishlaydi.

Izohlar uchun botni bog‘langan muhokama guruhiga administrator sifatida qo‘shing va bilimlar bo‘limida izohlarga javobni yoqing. Bot Telegram avtomatik uzatgan reklama postiga bevosita matnli javoblarni taniydi. Avval botga shaxsiy yozganlarga shaxsiy javob berishga urinadi. Qolganlarga guruhda Start havolasini beradi. Boshqa postlar va ichma-ich izohlar bu oqimga kirmaydi.

## Statistika

Worker obunachi sonini har soatda getChatMemberCount bilan oladi. Boshqaruv oynasida qo‘lda yangilash ham bor. Ko‘rsatiladigan sof farq oxirgi 168 ta o‘lchov orasidagi farq. Bu son postlarga avtomatik taqsimlanmaydi.

Ko‘rish, ulashish va post orqali qo‘shilganlar uchun qo‘lda kiritish mavjud. Telegram Bot API ushbu hisoblagichlarni bermaydi. Avtomatik import uchun o‘zingiz boshqaradigan, kanal statistikasi bilan ishlashga ruxsatli HTTPS adapterga TG_STATS_URL va TG_STATS_KEY ni sozlang. Adapter bu repozitoriyga kirmaydi. Ulanmasa raqamlar bo‘sh qoladi. Har bir so‘rov Bearer orqali yuboriladi.

~~~json
{"posts":[{"id":"job-uuid","chat":"-100123456789","message_id":"42"}]}
~~~

Javob namunasi

~~~json
[{"id":"job-uuid","views":540,"forwards":31,"joined":4}]
~~~

joined ma’lum bo‘lmasa uni yubormang. Worker so‘nggi 30 kundagi xabarlarni 100 tadan oladi. Tahlil oxirgi 100 postning mavjud qiymatlarini tur va Toshkent soati bo‘yicha o‘rtachalaydi. Postlar soni ham ko‘rsatiladi.

## Tekshiruv

Node.js 24 da pnpm test, pnpm typecheck va pnpm build. Integratsiya uchun loyiha ildizida npm install --prefix tests/integration --package-lock=false va node tests/integration/sellers.mjs. Sinov vaqtinchalik PGlite bazasi hamda taqlid qilingan Telegram va Gemini javoblarini ishlatadi.
