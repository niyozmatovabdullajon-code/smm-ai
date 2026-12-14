export type PlanId = 'start' | 'bloger' | 'pro' | 'vip'

export type Plan = {
  id: PlanId
  name: string
  price: number
  limit: number
  limitLabel: string
  features: string[]
  popular?: boolean
}

export const PLANS: Plan[] = [
  {
    id: 'start',
    name: 'Start',
    price: 0,
    limit: 3,
    limitLabel: '3 ta bonus',
    features: ['3 ta bepul AI limit', 'Do‘st taklif qilsangiz +3 bonus', 'Ovozdan Post xizmati'],
  },
  {
    id: 'bloger',
    name: 'Bloger / Ustoz',
    price: 79000,
    limit: 50,
    limitLabel: '50 limit',
    features: ['50 ta AI limit', 'AI Video Studiya', 'O‘zbekcha AI subtitrlar', 'Fon musiqasi kutubxonasi'],
  },
  {
    id: 'pro',
    name: 'Pro Biznes',
    price: 149000,
    limit: 150,
    limitLabel: '150 limit',
    features: ['150 ta AI limit', 'TG Avto-Admin', 'Insta Sotuvchi 24/7', 'Ko‘zoynak Jonli Rejimi'],
    popular: true,
  },
  {
    id: 'vip',
    name: 'VIP Ekotizim',
    price: 299000,
    limit: 500,
    limitLabel: '500+ limit',
    features: ['500+ AI limit', 'Barcha xizmatlar', 'Shaxsiy menejer', 'Ustuvor eksport (HD)'],
  },
]

export const formatSum = (value: number) =>
  value === 0 ? '0 so‘m' : `${value.toLocaleString('ru-RU').replace(/,/g, ' ')} so‘m`

export type ServiceId = 'ovoz' | 'video' | 'tg' | 'insta'

export const SERVICES: {
  id: ServiceId
  title: string
  description: string
  icon: string
  badge?: string
  features: string[]
}[] = [
  {
    id: 'ovoz',
    title: 'Ovozdan Post',
    description: 'Ovozli xabarni Telegram va Instagram postga aylantirish',
    icon: '/icons/ovoz.png',
    features: ['Ovozli xabarni matnga o‘girish', 'Telegram va Instagram formatida post', 'Avtomatik heshteglar va sarlavha'],
  },
  {
    id: 'video',
    title: 'AI Video Studiya',
    description: 'Subtitrlar, kesish, Intro/Outro, diktor ovozi va fon musiqasi',
    icon: '/icons/video.png',
    badge: 'YANGI',
    features: [],
  },
  {
    id: 'tg',
    title: 'TG Avto-Admin',
    description: 'Kanallarga avtomatik postlar, testlar va pullik obunalar',
    icon: '/icons/bot.png',
    features: ['Rejalashtirilgan avtomatik postlar', 'Viktorina va testlar', 'Pullik obuna boshqaruvi'],
  },
  {
    id: 'insta',
    title: 'Insta Sotuvchi',
    description: 'Direct va Reels izohlariga 24/7 AI avto-javob',
    icon: '/icons/insta.png',
    features: ['Direct xabarlarga 24/7 javob', 'Reels izohlariga avto-javob', 'Buyurtmalarni yig‘ish'],
  },
]

export type VoiceStyle = {
  id: string
  title: string
  description: string
  rate: number
  pitch: number
}

export const VOICE_STYLES: VoiceStyle[] = [
  { id: 'diktor', title: 'Studiya / Diktor ovozi', description: 'Shovqinsiz, chuqur teleboshlovchi tembri', rate: 0.9, pitch: 0.8 },
  { id: 'jurnalist', title: 'Jurnalist uslubi', description: 'Tezkor, energetik reportaj va Reels uchun', rate: 1.2, pitch: 1.05 },
  { id: 'tabiiy', title: 'Tabiiy jonli ovoz', description: 'O‘z ovozingizni tozalab, tiniqlashtirish', rate: 1, pitch: 1 },
  { id: 'dublyaj', title: 'AI Dublyaj (Matndan)', description: 'Yozilgan matnni professional o‘zbekcha diktorga', rate: 1, pitch: 0.95 },
]

export const MUSIC_TRACKS = [
  { id: 'tinch', title: 'Tinch tong', mood: 'Tinch', duration: '2:14' },
  { id: 'motiv', title: 'Oldinga qadam', mood: 'Motivatsion', duration: '1:48' },
  { id: 'trend', title: 'Reels trend beat', mood: 'Trend', duration: '0:58' },
  { id: 'korporativ', title: 'Biznes ritm', mood: 'Korporativ', duration: '2:30' },
  { id: 'milliy', title: 'Dutor sadosi', mood: 'Milliy', duration: '1:36' },
]

export const HOOK_TEMPLATES = [
  'Bu xatoni 90% odam qiladi…',
  'O‘zbekistonda yangi davr boshlandi!',
  '3 soniyada e’tiboringizni tortaman',
  'Buni hech kim aytmagan edi…',
  'Natijani ko‘rib hayron qolasiz!',
]

export type Subtitle = {
  id: string
  start: number
  text: string
  highlights: Record<number, 'yellow' | 'red'>
}

export const INITIAL_SUBTITLES: Subtitle[] = [
  { id: 's1', start: 0, text: 'Bizning o‘quv markazimizda', highlights: { 1: 'yellow' } },
  { id: 's2', start: 5, text: 'har bir dars amaliyotga asoslangan', highlights: { 3: 'yellow' } },
  { id: 's3', start: 12, text: 'Birinchi darsni bepul sinab ko‘ring', highlights: { 1: 'red' } },
  { id: 's4', start: 20, text: 'Ro‘yxatdan o‘tish uchun havola izohda', highlights: {} },
]

export const NICHES = [
  { id: 'oquv', label: 'O‘quv markazi' },
  { id: 'dokon', label: 'Do‘kon' },
  { id: 'usta', label: 'Ustachilik' },
  { id: 'blog', label: 'Shaxsiy blog' },
] as const

export type NicheId = (typeof NICHES)[number]['id']

export const POST_VOICE_STYLES = [
  { id: 'tabiiy', label: 'Tabiiy' },
  { id: 'diktor', label: 'Diktor' },
  { id: 'jurnalist', label: 'Jurnalist' },
] as const

export type PostVoiceId = (typeof POST_VOICE_STYLES)[number]['id']

export type LeadStatus = 'yangi' | 'boglanildi' | 'sotib_oldi'

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  yangi: 'Yangi',
  boglanildi: 'Bog‘lanildi',
  sotib_oldi: 'Sotib oldi',
}
