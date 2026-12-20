# Biznes vositalari va tezkor video dars

## Ishga tushirish

1. Avvalgi migratsiyalar, jumladan db/telegram-growth.sql o‘rnatilgan PostgreSQL bazasini zaxiralang. Kodni chiqarishdan oldin db/business.sql ni jadval egasi sifatida bajaring. Yangi jadvallarda RLS yoqiladi. DATABASE_URL serverda qoladi.
2. Avvalgi BOT_ENCRYPTION_KEY, APP_URL, SMM_ORIGIN, CRON_SECRET qiymatlarini saqlang. Slaydlar uchun GEMINI_API_KEY va mos GEMINI_MODEL kerak.
3. Kod chiqarilgach, har bir ishlatiladigan brendda Telegram sotuvchisini qayta saqlang. Shunda webhook message, callback_query va chat_member hodisalarini oladi. Kanal botidan farq qilsa, aynan sotuvchi botga ham admin huquqlarini bering. Reklama CRM da egaga bildirishnomalarni ulang.
4. Serverda avvalgi node scripts/telegram-worker.mjs jarayoni yoki himoyalangan Telegram cron ishlasin. Botni o‘chirish yoki worker to‘xtashi eslatma va muddat nazoratini ham to‘xtatadi. Navbat har chaqiruvda 30 tagacha vazifani oladi. Katta guruhlarda yoki Telegram sekinlashsa kechikish mumkin. Tasdiqlanmagan yuborish qayta uriniladi, tarmoq uzilishida takror xabar ehtimoli bor.
5. Profil → Telegram kanalini ulash va boshqarish → Biznes vositalari. Avval alohida sinov kanalida tekshiring. Yangi qabulni to‘xtatish havolani yopadi. Oldingi ro‘yxatlar, berilgan bonuslar va tasdiqlangan obunalar saqlanadi.

## Sovg‘a va taklif

Har satrga @username yoki manfiy ID va Telegram taklif havolasini kiriting. 8 tagacha kanal qo‘shiladi. Instagram sahifasi ixtiyoriy, Instagram obunasi tekshirilmaydi. PDF bazada saqlanadi. Chegara 8 MB, hosting bundan past limit qo‘yishi mumkin. Havola orqali berilgan materialni oluvchi boshqalarga yubora oladi.

Bot Start dan keyin har bir a’zolikni tekshiradi. Yetishmagan a’zoliklar 24 soat kuzatiladi. Botga a’zolik hodisasi kelmasa, foydalanuvchi tekshirish tugmasini bosadi.

Botda /ref dasturlarni ochadi. Har kampaniyada bitta Telegram ID bir marta hisoblanadi. O‘z havolasi va qayta kirish ball bermaydi. Bu avvaldan kanalda bo‘lgan, lekin kampaniyada qatnashmagan a’zoni ham hisoblaydi. Yangi kanal a’zolari statistikasi sifatida ishlatmang.

Belgilangan maqsadga yetganda yopiq material yuboriladi yoki limit beriladi. Mukofot bir martalik. Bot bergan shaxsiy ulash kodini Profil → Bonus kodi ga oldindan kiriting. Kodni boshqalarga yubormang. Ulangan kabinetga limit avtomatik o‘tadi. Kabinet ulanmagan yoki mablag‘ yetishmagan bo‘lsa, bot bergan yutuq kodini shu joyda ishlating. Limit tashkilotchining band qilinmagan balansidan o‘tadi. Alohida umumiy xarajat chegarasi yo‘q. Qabulni kerakli paytda to‘xtating.

## Vebinar

Vebinar jonli efir yoki oldindan yozilgan dars havolasini tarqatadi. Efirni tashqi xizmat boshqaradi. Sana va vaqt Toshkent bo‘yicha. Ro‘yxatdan o‘tganlarga kelajakdagi 24 soat, 60 daqiqa, 15 daqiqa va boshlanish xabarlari, yakunda esa tarif va to‘lov tugmasi yuboriladi. O‘tib ketgan oraliqlar tashlab ketiladi. Yakuniy taklif bir kun ichida yuboriladi. Bot tasdiq xabaridagi bekor qilish buyrug‘i shu darsning qolgan xabarlarini to‘xtatadi.

## VIP

Yopiq kanal yoki superguruhda sotuvchi botga taklif va cheklash huquqlari kerak. Har tarifga alohida havola yarating. Mavjud chek bot so‘roviga rasm yoki PDF javob sifatida yuboriladi. Egasi kabinetdan chekni shaxsiy botiga yuborib tekshiradi. Qarordan keyin bazadagi fayl identifikatori o‘chiriladi. Telegramdagi nusxalar alohida saqlanadi. Chekni takror ishlatishdan saqlanish uchun tranzaksiya identifikatorini hisobingizdagi tushum bilan solishtiring.

Bu modul bank to‘lovini tasdiqlamaydi. Telegram ichida raqamli mahsulot va xizmatlarni sotishda Telegram Stars talablarini bajaring. Ushbu yangilanish Stars kassasini o‘rnatmaydi. Raqamli xizmat uchun mavjud Stars hisob-fakturasi havolasidan foydalaning va to‘lovni tekshiring. https://core.telegram.org/bots/payments-stars

Tasdiqdan so‘ng obuna keyingi muddatga uzayadi. Yangi havola bir vaqtning o‘zida bir kishiga, 24 soatga beriladi. Kirish hodisasi kelganda bot havolani bekor qiladi. Telegram havolani muayyan shaxsga oldindan bog‘lamaydi. Uni ulashmang. Muddati o‘tgan havolani yangilash uchun faol a’zo tarifni qayta ochadi. Boshqa taklif havolalari ochiq qolsa, chiqarilgan kishi qayta kirishi mumkin. 3 kun oldin eslatma yuboriladi. Muddati tugaganda ban va unban bajariladi.

## Shorts

Profil → Tezkor video dars. Gemini 4–6 slayd yaratadi, muvaffaqiyatli so‘rov uchun 1 limit. Qo‘lda 4 slaydni bepul tayyorlash ham mumkin. Brend, logotip, shaffoflik va joylashuv kabinetdan olinadi. Matnni tekshiring, davomiylik va o‘zingiz foydalanishga haqli musiqani tanlang yoki ichki kuyni ishlating. Eksport paytida oynani faol tuting. Brauzer qo‘lloviga qarab MP4 yoki WebM fayli hosil bo‘ladi. Ayrim platformalar WebM uchun MP4 ga o‘girishni talab qilishi mumkin.

## Sinov

Node 24. pnpm test, pnpm typecheck, pnpm build. Integratsiya uchun loyiha ildizida npm install --prefix tests/integration --package-lock=false va node tests/integration/sellers.mjs. PGlite sinovi tashqi API javoblarini taqlid qiladi.
