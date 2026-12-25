/**
 * Разовый скрипт: заводит подкатегорию BERK membrane в «Рулонной гидроизоляции» и четыре товара
 * партнёра «Берк Герден» — Berk Alem Membrane Стандарт и Berk Tera Premium (ЭПП и ЭКП) — на всех 5 языках.
 * У «Премиума» те же характеристики и техлисты, что у «Стандарта».
 * Данные взяты из технических листов производителя (scripts/data/berk/*.pdf),
 * во вкладке документов — каталог Berk Gerden и сертификат.
 *
 * Марка P5000 (5 мм) есть в техлисте, но на сайте не показывается — решение владельца.
 *
 * Повторный запуск безопасен: найденные по slug записи обновляются, а не дублируются.
 * Цены — «от», в сумах за м². Фото у ЭПП и ЭКП одной марки общее.
 *
 * Запуск: pnpm tsx scripts/addBerkProducts.ts
 * На проде — с томом медиа (иначе файлы останутся во временном контейнере) и с
 * NODE_ENV=production (иначе Payload в dev-режиме начнёт править схему базы):
 * docker compose --profile migrate run --rm -e NODE_ENV=production \
 *   -v marja-website_media-uploads:/app/public/media migrate pnpm tsx scripts/addBerkProducts.ts
 */
import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload, type Payload } from 'payload'

dotenv.config()

const dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.resolve(dirname, 'data/berk')

type Locale = 'ru' | 'uz' | 'en' | 'tg' | 'kk'
const LOCALES: Locale[] = ['ru', 'uz', 'en', 'tg', 'kk']
type L10n = Record<Locale, string>

const ROOT_CATEGORY_SLUG = 'rulonnaya-gidroizolyacziya'
/** Порядок подкатегорий в меню и каталоге. */
const CATEGORY_ORDER = [
  'izomembrane',
  'roofizol',
  'berk',
  'folgoizol',
  'sigment-poliizol',
  'sigment-gidroizol',
  'sigment-izol',
]
const PHYS_MECH_GROUP_ID = 1 // «Физико-механические характеристики»
const context = { disableRevalidate: true }

// ── rich text ──────────────────────────────────────────────────────────────

const text = (t: string, bold = false) => ({
  type: 'text',
  text: t,
  format: bold ? 1 : 0,
  mode: 'normal',
  style: '',
  detail: 0,
  version: 1,
})

/** Абзац в стиле остальных карточек: «Хранение: …» с жирной подписью. */
const paragraph = (label: string | null, body: string) => ({
  type: 'paragraph',
  format: '',
  indent: 0,
  version: 1,
  direction: 'ltr',
  textFormat: 0,
  textStyle: '',
  children: label ? [text(`${label}: `, true), text(body)] : [text(body)],
})

const richText = (paragraphs: { label: string | null; body: string }[]) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: paragraphs.map((p) => paragraph(p.label, p.body)),
  },
})

// ── общие для обоих товаров тексты ─────────────────────────────────────────

const LABELS: Record<Locale, Record<'use' | 'base' | 'install' | 'storage' | 'transport' | 'grades', string>> = {
  ru: { use: 'Применение', base: 'Основание', install: 'Монтаж', storage: 'Хранение', transport: 'Транспортировка', grades: 'Марки' },
  uz: { use: "Qo'llanilishi", base: 'Asos', install: 'Montaj', storage: 'Saqlash', transport: 'Tashish', grades: 'Markalar' },
  en: { use: 'Application', base: 'Substrate', install: 'Installation', storage: 'Storage', transport: 'Transportation', grades: 'Grades' },
  tg: { use: 'Истифода', base: 'Асос', install: 'Насб', storage: 'Нигоҳдорӣ', transport: 'Интиқол', grades: 'Маркаҳо' },
  kk: { use: 'Қолданылуы', base: 'Негіз', install: 'Монтаж', storage: 'Сақтау', transport: 'Тасымалдау', grades: 'Маркалар' },
}

/** Свойства модифицированного битума — одинаковы в обоих техлистах. */
const BITUMEN_BENEFITS: L10n = {
  ru: 'Модифицированный битум продлевает срок службы, высокая теплостойкость и гибкость исключают «сползание» кровли с вертикальных поверхностей на солнце, а синтетическая основа даёт высокую прочность на разрыв. С материалом можно работать при отрицательных температурах.',
  uz: "Modifikatsiyalangan bitum xizmat muddatini uzaytiradi, yuqori issiqlikka chidamlilik va egiluvchanlik quyosh ta'sirida tomning vertikal yuzalardan «sirpanib tushishi»ga yo'l qo'ymaydi, sintetik asos esa uzilishga yuqori mustahkamlik beradi. Material bilan manfiy haroratda ham ishlash mumkin.",
  en: 'Modified bitumen extends the service life, high heat resistance and flexibility keep the roofing from sliding off vertical surfaces in the sun, and the synthetic carrier gives high tensile strength. The material can be installed at sub-zero temperatures.',
  tg: 'Битуми модификатсияшуда мӯҳлати хизматро дароз мекунад, гармитобоварӣ ва чандирии баланд «лағжидани» бомро аз сатҳҳои амудӣ дар зери офтоб пешгирӣ мекунад, асоси синтетикӣ ба канда шудан мустаҳкамии баланд медиҳад. Бо мавод дар ҳарорати манфӣ низ кор кардан мумкин аст.',
  kk: 'Модификацияланған битум қызмет ету мерзімін ұзартады, жоғары жылуға төзімділік пен икемділік күн астында шатырдың тік беттерден «сырғуын» болдырмайды, ал синтетикалық негіз үзілуге жоғары беріктік береді. Материалмен теріс температурада да жұмыс істеуге болады.',
}

const OBJECTS: L10n = {
  ru: 'Подходит для жилых, общественных, промышленных и торговых объектов, складов и гаражей.',
  uz: "Turar-joy, jamoat, sanoat va savdo obyektlari, omborlar va garajlar uchun mos.",
  en: 'Suitable for residential, public, industrial and retail buildings, warehouses and garages.',
  tg: 'Барои объектҳои истиқоматӣ, ҷамъиятӣ, саноатӣ ва савдо, анборҳо ва гаражҳо мувофиқ аст.',
  kk: 'Тұрғын үй, қоғамдық, өнеркәсіптік және сауда нысандарына, қоймалар мен гараждарға жарамды.',
}

const SUBSTRATE_PREP: L10n = {
  ru: 'Основание должно быть прочным, сухим, ровным и чистым; его грунтуют битумным праймером из расчёта 0,3–0,5 кг/м².',
  uz: "Asos mustahkam, quruq, tekis va toza bo'lishi kerak; u 0,3–0,5 kg/m² sarf bilan bitum praymer bilan gruntlanadi.",
  en: 'The substrate must be sound, dry, even and clean; it is primed with bitumen primer at 0.3–0.5 kg/m².',
  tg: 'Асос бояд мустаҳкам, хушк, ҳамвор ва тоза бошад; онро бо праймери битумӣ бо сарфи 0,3–0,5 кг/м² грунт мекунанд.',
  kk: 'Негіз берік, құрғақ, тегіс және таза болуы керек; оны 0,3–0,5 кг/м² шығынмен битумды праймермен грунттайды.',
}

const UNROLL: L10n = {
  ru: 'Рулон раскатывают «на себя», избегая перегрева лицевой стороны.',
  uz: "Rulon «o'ziga qarab» yoyiladi, old tomonini qizdirib yubormaslik kerak.",
  en: 'Unroll towards yourself and avoid overheating the top surface.',
  tg: 'Ролро «ба сӯи худ» паҳн мекунанд ва аз гарм шудани аз ҳад зиёди тарафи рӯ худдорӣ мекунанд.',
  kk: 'Орамды «өзіне қарай» жаяды, бет жағын қыздырып жібермеу керек.',
}

/** По каталогу Berk Gerden; в старых техлистах уже: ЭПП −5…+35 °C, ЭКП +5…+35 °C. */
const WORK_TEMP: L10n = {
  ru: `Рекомендуемая температура работ — от −15 до +45 °C; после хранения на холоде материал выдерживают не менее 24 ч при температуре от +18 °C.`,
  uz: `Tavsiya etilgan ish harorati — −15 dan +45 °C gacha; sovuqda saqlangan material ishlatishdan oldin kamida 24 soat +18 °C dan yuqori haroratda saqlanadi.`,
  en: `Recommended working temperature: −15 to +45 °C; after cold storage keep the material at +18 °C or above for at least 24 hours before use.`,
  tg: `Ҳарорати тавсияшавандаи кор — аз −15 то +45 °C; маводи дар хунукӣ нигоҳдошташударо пеш аз истифода на камтар аз 24 соат дар ҳарорати аз +18 °C боло нигоҳ медоранд.`,
  kk: `Ұсынылатын жұмыс температурасы — −15-тен +45 °C-қа дейін; суықта сақталған материалды қолданар алдында кемінде 24 сағат +18 °C-тан жоғары температурада ұстайды.`,
}

const STORAGE: L10n = {
  ru: 'Рулоны хранятся вертикально в один ряд по высоте на поддонах под термоусадочной плёнкой, защищёнными от влаги, прямого солнца и нагрева, не ближе 1 м от отопительных приборов. Гарантийный срок хранения — 12 месяцев с даты изготовления.',
  uz: "Rulonlar termoqisqaruvchi plyonka bilan qoplangan poddonlarda vertikal holatda bir qator qilib, namlik, to'g'ridan-to'g'ri quyosh nuri va qizishdan himoyalangan holda, isitish asboblaridan kamida 1 m masofada saqlanadi. Kafolatli saqlash muddati — ishlab chiqarilgan sanadan boshlab 12 oy.",
  en: 'Rolls are stored upright in a single tier on pallets wrapped in shrink film, protected from moisture, direct sunlight and heat, at least 1 m from heaters. Guaranteed shelf life — 12 months from the date of manufacture.',
  tg: 'Ролҳо дар ҳолати амудӣ дар як қатор дар паллетҳои бо плёнкаи термокашишӣ пӯшонидашуда, дар ҷои аз намӣ, нури мустақими офтоб ва гармшавӣ ҳифзшуда, на наздиктар аз 1 м аз асбобҳои гармидиҳӣ нигоҳ дошта мешаванд. Мӯҳлати кафолатии нигоҳдорӣ — 12 моҳ аз санаи истеҳсол.',
  kk: 'Орамдар термоотырғыш үлдірмен жабылған поддондарда тік күйде бір қатармен, ылғалдан, тікелей күн сәулесінен және қызудан қорғалған жерде, жылыту құралдарынан кемінде 1 м қашықтықта сақталады. Кепілдікті сақтау мерзімі — дайындалған күннен бастап 12 ай.',
}

const transport = (perPallet: L10n): L10n => ({
  ru: `Вертикально на поддонах, по правилам, действующим на данном виде транспорта. На поддоне — ${perPallet.ru}.`,
  uz: `Poddonlarda vertikal holatda, ushbu transport turida amal qiluvchi qoidalarga muvofiq. Bir poddonda — ${perPallet.uz}.`,
  en: `Upright on pallets, following the rules for the given mode of transport. ${perPallet.en} per pallet.`,
  tg: `Дар ҳолати амудӣ дар паллетҳо мувофиқи қоидаҳои амалкунандаи ҳамин навъи нақлиёт. Дар як паллет — ${perPallet.tg}.`,
  kk: `Поддондарда тік күйде, осы көлік түрінде қолданылатын ережелерге сәйкес. Бір поддонда — ${perPallet.kk}.`,
})

const QUALITY_NOTE: L10n = {
  ru: 'Качество по ГОСТ 30547-97. Методы испытаний — ГОСТ 2678-94.',
  uz: "Sifati GOST 30547-97 bo'yicha. Sinov usullari — GOST 2678-94.",
  en: 'Quality per GOST 30547-97. Test methods — GOST 2678-94.',
  tg: 'Сифат мувофиқи ГОСТ 30547-97. Усулҳои санҷиш — ГОСТ 2678-94.',
  kk: 'Сапасы ГОСТ 30547-97 бойынша. Сынақ әдістері — ГОСТ 2678-94.',
}

const WARRANTY_NOTE: L10n = {
  ru: 'Изготовитель гарантирует соответствие качества продукта требованиям стандарта при соблюдении потребителем условий транспортирования, хранения и норм производства строительных работ.',
  uz: "Ishlab chiqaruvchi iste'molchi tashish, saqlash shartlari va qurilish ishlarini bajarish me'yorlariga rioya qilganda mahsulot sifatining standart talablariga muvofiqligini kafolatlaydi.",
  en: 'The manufacturer guarantees that the product meets the standard, provided the customer follows the transportation and storage conditions and construction work standards.',
  tg: 'Истеҳсолкунанда мутобиқати сифати маҳсулотро ба талаботи стандарт кафолат медиҳад, агар истеъмолкунанда шартҳои интиқол, нигоҳдорӣ ва меъёрҳои иҷрои корҳои сохтмониро риоя кунад.',
  kk: 'Өндіруші тұтынушы тасымалдау, сақтау шарттары мен құрылыс жұмыстарын жүргізу нормаларын сақтаған жағдайда өнім сапасының стандарт талаптарына сәйкестігіне кепілдік береді.',
}

const STANDARD_LABEL: L10n = {
  ru: 'Нормы по ГОСТ 30547-97',
  uz: 'GOST 30547-97 me’yorlari',
  en: 'GOST 30547-97 requirements',
  tg: 'Меъёрҳо аз рӯи ГОСТ 30547-97',
  kk: 'ГОСТ 30547-97 нормалары',
}

/** Документы — общие для всех четырёх товаров. Названия разделов — как у остальных товаров сайта. */
const DOCUMENTS: { pdf: string; category: L10n; label: L10n }[] = [
  {
    pdf: 'Katalog-Berk-Gerden.pdf',
    category: {
      ru: 'Рекламные материалы',
      uz: 'Reklama materiallari',
      en: 'Promotional Materials',
      tg: 'Маводҳои таблиғотӣ',
      kk: 'Жарнамалық материалдар',
    },
    label: {
      ru: 'Каталог продукции Berk Gerden',
      uz: 'Berk Gerden mahsulotlari katalogi',
      en: 'Berk Gerden Product Catalog',
      tg: 'Каталоги маҳсулоти Berk Gerden',
      kk: 'Berk Gerden өнімдерінің каталогы',
    },
  },
  {
    // № TM795.4.0182, действует до 08.04.2027
    pdf: 'Sertifikat-Berk-Gerden.pdf',
    category: { ru: 'Сертификат', uz: 'Sertifikat', en: 'Certificate', tg: 'Сертификат', kk: 'Сертификат' },
    label: {
      ru: 'Сертификат соответствия Berk Gerden',
      uz: 'Berk Gerden muvofiqlik sertifikati',
      en: 'Berk Gerden Certificate of Conformity',
      tg: 'Сертификати мутобиқати Berk Gerden',
      kk: 'Berk Gerden сәйкестік сертификаты',
    },
  },
]

// ── новые характеристики ───────────────────────────────────────────────────

/**
 * Водонепроницаемость в техлистах Berk меряется при 0,001 МПа (1 кПа) 72 ч —
 * это другая методика, чем у существующей характеристики «при давлении 10 кПа»,
 * поэтому заводится отдельная. Потери посыпки на сайте раньше не было.
 */
const NEW_ATTRIBUTES: { slug: string; type: 'text' | 'number'; unit: string | null; name: L10n }[] = [
  {
    slug: 'waterproofness-0001mpa-72h',
    type: 'text',
    unit: null,
    name: {
      ru: 'Водонепроницаемость при давлении 0,001 МПа в течение 72 ч',
      uz: "0,001 MPa bosimda 72 soat davomida suv o'tkazmaslik",
      en: 'Water-tightness at 0.001 MPa for 72 h',
      tg: 'Обногузаронӣ дар фишори 0,001 МПа дар давоми 72 соат',
      kk: '0,001 МПа қысымда 72 сағат бойы су өткізбеушілік',
    },
  },
  {
    slug: 'granule-loss-g',
    type: 'number',
    unit: 'г',
    name: {
      ru: 'Потеря посыпки, не более',
      uz: "Sepilma yo'qotilishi, ko'p emas",
      en: 'Granule loss, not more than',
      tg: 'Талафи пошиш, на бештар аз',
      kk: 'Себіндінің жоғалуы, артық емес',
    },
  },
]

// ── товары ─────────────────────────────────────────────────────────────────

/**
 * [slug характеристики, значение из техлиста, норма ГОСТ 30547-97].
 * Нормы взяты из карточек других рулонных товаров: Izomembrane ЭПП/ЭКП, масса
 * при 3 мм — Полиизол ЭПП, гибкость на брусе R=15 — Изол и Фольгоизол.
 * Для удлинения, водопоглощения, водонепроницаемости при
 * 0,001 МПа и потери посыпки норм на сайте нет.
 * Масса и гибкость Berk ниже этих норм — владелец сверяет цифры со специалистами.
 */
type Spec = [slug: string, value: string, standard?: string]

type ProductDef = {
  slug: string
  /** Фото рулона из scripts/data/berk */
  image: string
  /** «Цена от», сум за м² — за самую тонкую марку */
  price: number
  title: L10n
  shortDescription: L10n
  description: Record<Locale, { label: string | null; body: string }[]>
  /** attribute slug → значение; значения не локализуются, как у остальных товаров */
  specs: Spec[]
}

const L = (locale: Locale) => LABELS[locale]

const EPP_INTRO: L10n = {
  ru: 'Berk Alem Membrane Стандарт ЭПП изготавливается нанесением битумно-полимерного вяжущего на армирующую полиэфирную основу. Полотно с двух сторон защищено от слипания в рулоне полимерной плёнкой.',
  uz: "Berk Alem Membrane Standart EPP armaturalovchi poliefir asosga bitum-polimer bog'lovchi surtish yo'li bilan ishlab chiqariladi. Polotno ikki tomondan rulonda yopishib qolishdan polimer plyonka bilan himoyalangan.",
  en: 'Berk Alem Membrane Standard EPP is made by coating a reinforcing polyester carrier with a bitumen-polymer binder. Both sides are protected from sticking in the roll by a polymer film.',
  tg: 'Berk Alem Membrane Standart EPP бо роҳи молидани часпаки битумӣ-полимерӣ ба асоси мустаҳкамкунандаи полиэфирӣ истеҳсол мешавад. Ҳар ду тарафи матоъ бо плёнкаи полимерӣ аз часпидан дар рол ҳифз шудааст.',
  kk: 'Berk Alem Membrane Стандарт ЭПП арматуралаушы полиэфир негізге битум-полимерлі тұтқыр затты жағу арқылы жасалады. Полотно екі жағынан орамда жабысып қалудан полимер үлдірмен қорғалған.',
}

const EPP_USE: L10n = {
  ru: 'нижний (подкладочный) слой кровельного ковра, гидроизоляция строительных конструкций зданий и сооружений.',
  uz: "tom gilamining pastki (taglik) qatlami, bino va inshootlar qurilish konstruksiyalarini gidroizolyatsiya qilish.",
  en: 'bottom (underlay) layer of the roofing system, waterproofing of building structures.',
  tg: 'қабати поёнии (зерини) қолини бом, гидроизолятсияи конструксияҳои сохтмонии биноҳо ва иншоот.',
  kk: 'шатыр кілемінің төменгі (астарлық) қабаты, ғимараттар мен құрылыстардың құрылыс конструкцияларын гидрооқшаулау.',
}

const EPP_BASE: L10n = {
  ru: 'бетон и железобетон, асфальтобетон, цементно-песчаная и сухая стяжка, теплоизоляционные плиты (с механическим креплением к несущему основанию), старое кровельное покрытие (после обработки праймером).',
  uz: "beton va temir-beton, asfaltbeton, sement-qum va quruq styajka, issiqlik izolyatsiya plitalari (yuk ko'taruvchi asosga mexanik mahkamlanganda), eski tom qoplamasi (praymer bilan ishlov berilgandan keyin).",
  en: 'concrete and reinforced concrete, asphalt concrete, cement-sand and dry screed, insulation boards (mechanically fixed to the structural deck), old roofing (after priming).',
  tg: 'бетон ва оҳанбетон, асфалтбетон, стяжкаи сементӣ-регӣ ва хушк, плитаҳои гармиизолятсионӣ (ҳангоми маҳкамкунии механикӣ ба асоси борбардор), рӯйпӯши кӯҳнаи бом (баъд аз коркард бо праймер).',
  kk: 'бетон және темірбетон, асфальтбетон, цемент-құм және құрғақ стяжка, жылу оқшаулағыш плиталар (көтергіш негізге механикалық бекіткенде), ескі шатыр жабыны (праймермен өңдегеннен кейін).',
}

const EPP_INSTALL: L10n = {
  ru: 'сплошное наплавление газовой горелкой или механическое крепление прижимными дюбелями к несущему основанию.',
  uz: "gaz gorelkasi bilan yaxlit naplavlash yoki yuk ko'taruvchi asosga bosuvchi dyubellar bilan mexanik mahkamlash.",
  en: 'full torch-bonding with a gas torch, or mechanical fixing to the structural deck with roofing anchors.',
  tg: 'гудохта часпонидани яклухт бо горелкаи газӣ ё маҳкамкунии механикӣ бо дюбелҳои фишордиҳанда ба асоси борбардор.',
  kk: 'газ оттығымен тұтас балқытып жабыстыру немесе көтергіш негізге қысқыш дюбельдермен механикалық бекіту.',
}

const EPP_GRADES: L10n = {
  ru: 'P3000 — 3 мм, 3,8 кг/м², рулон 1×10 м; P4000 — 4 мм, 4,5 кг/м², рулон 1×10 м.',
  uz: 'P3000 — 3 mm, 3,8 kg/m², rulon 1×10 m; P4000 — 4 mm, 4,5 kg/m², rulon 1×10 m.',
  en: 'P3000 — 3 mm, 3.8 kg/m², roll 1×10 m; P4000 — 4 mm, 4.5 kg/m², roll 1×10 m.',
  tg: 'P3000 — 3 мм, 3,8 кг/м², рол 1×10 м; P4000 — 4 мм, 4,5 кг/м², рол 1×10 м.',
  kk: 'P3000 — 3 мм, 3,8 кг/м², орам 1×10 м; P4000 — 4 мм, 4,5 кг/м², орам 1×10 м.',
}

const EKP_INTRO: L10n = {
  ru: 'Berk Alem Membrane Стандарт ЭКП изготавливается нанесением битумно-полимерного вяжущего на армирующую полиэфирную или стеклотканевую основу. Верхняя сторона покрыта крупнозернистой сланцевой посыпкой, которая защищает материал от солнечного ультрафиолета.',
  uz: "Berk Alem Membrane Standart EKP armaturalovchi poliefir yoki shisha mato asosga bitum-polimer bog'lovchi surtish yo'li bilan ishlab chiqariladi. Yuqori tomoni materialni quyosh ultrabinafsha nurlaridan himoya qiluvchi yirik donali slanets sepilma bilan qoplangan.",
  en: 'Berk Alem Membrane Standard EKP is made by coating a reinforcing polyester or fiberglass carrier with a bitumen-polymer binder. The top side is covered with coarse slate granules that protect the material from UV radiation.',
  tg: 'Berk Alem Membrane Standart EKP бо роҳи молидани часпаки битумӣ-полимерӣ ба асоси мустаҳкамкунандаи полиэфирӣ ё шишаматоӣ истеҳсол мешавад. Тарафи болоӣ бо пошиши дағалдонаи сланетсӣ пӯшонида шудааст, ки маводро аз нурҳои ултрабунафши офтоб ҳифз мекунад.',
  kk: 'Berk Alem Membrane Стандарт ЭКП арматуралаушы полиэфир немесе шыны мата негізге битум-полимерлі тұтқыр затты жағу арқылы жасалады. Жоғарғы жағы материалды күннің ультракүлгін сәулесінен қорғайтын ірі түйіршікті тақтатас себіндісімен жабылған.',
}

const EKP_USE: L10n = {
  ru: 'верхний (накрывочный) слой водоизоляционного ковра в новых кровлях, ремонт и восстановление старых кровельных покрытий.',
  uz: "yangi tomlarda suv izolyatsiya gilamining yuqori (qoplovchi) qatlami, eski tom qoplamalarini ta'mirlash va tiklash.",
  en: 'top (cap) layer of the waterproofing system on new roofs, repair and restoration of old roofing.',
  tg: 'қабати болоии (пӯшонанда) қолини обизолятсионӣ дар бомҳои нав, таъмир ва барқарорсозии рӯйпӯшҳои кӯҳнаи бом.',
  kk: 'жаңа шатырлардағы су оқшаулау кілемінің жоғарғы (жабын) қабаты, ескі шатыр жабындарын жөндеу және қалпына келтіру.',
}

const EKP_BASE: L10n = {
  ru: 'нижний слой кровельного ковра при устройстве новой кровли или старое кровельное покрытие (после обработки праймером).',
  uz: "yangi tom qurishda tom gilamining pastki qatlami yoki eski tom qoplamasi (praymer bilan ishlov berilgandan keyin).",
  en: 'the bottom layer of the roofing system on a new roof, or old roofing (after priming).',
  tg: 'қабати поёнии қолини бом ҳангоми сохтани боми нав ё рӯйпӯши кӯҳнаи бом (баъд аз коркард бо праймер).',
  kk: 'жаңа шатыр салғанда шатыр кілемінің төменгі қабаты немесе ескі шатыр жабыны (праймермен өңдегеннен кейін).',
}

const EKP_INSTALL: L10n = {
  ru: 'сплошное наплавление газовой или жидкостной горелкой на нижние слои кровельного ковра или загрунтованное основание.',
  uz: "tom gilamining pastki qatlamlariga yoki gruntlangan asosga gaz yoki suyuq yoqilg'i gorelkasi bilan yaxlit naplavlash.",
  en: 'full torch-bonding with a gas or liquid-fuel torch onto the underlying roofing layers or a primed substrate.',
  tg: 'гудохта часпонидани яклухт бо горелкаи газӣ ё моеъсӯз ба қабатҳои поёнии қолини бом ё ба асоси грунтшуда.',
  kk: 'шатыр кілемінің төменгі қабаттарына немесе грунтталған негізге газ немесе сұйық отынды оттықпен тұтас балқытып жабыстыру.',
}

const EKP_GRADES: L10n = {
  ru: 'PK3000 — 3 мм, 4,5 кг/м²; PK4000 — 4 мм, 5,0 кг/м². Рулон 1×10 м.',
  uz: 'PK3000 — 3 mm, 4,5 kg/m²; PK4000 — 4 mm, 5,0 kg/m². Rulon 1×10 m.',
  en: 'PK3000 — 3 mm, 4.5 kg/m²; PK4000 — 4 mm, 5.0 kg/m². Roll 1×10 m.',
  tg: 'PK3000 — 3 мм, 4,5 кг/м²; PK4000 — 4 мм, 5,0 кг/м². Рол 1×10 м.',
  kk: 'PK3000 — 3 мм, 4,5 кг/м²; PK4000 — 4 мм, 5,0 кг/м². Орам 1×10 м.',
}

const buildDescription = (
  intro: L10n,
  use: L10n,
  base: L10n,
  install: L10n,
  perPallet: L10n,
  grades: L10n,
) =>
  Object.fromEntries(
    LOCALES.map((l) => [
      l,
      [
        { label: null, body: `${intro[l]} ${BITUMEN_BENEFITS[l]}` },
        { label: L(l).use, body: `${use[l]} ${OBJECTS[l]}` },
        { label: L(l).base, body: `${base[l]} ${SUBSTRATE_PREP[l]}` },
        { label: L(l).install, body: `${install[l]} ${UNROLL[l]} ${WORK_TEMP[l]}` },
        { label: L(l).storage, body: STORAGE[l] },
        { label: L(l).transport, body: transport(perPallet)[l] },
        { label: L(l).grades, body: grades[l] },
      ],
    ]),
  ) as ProductDef['description']

const ALEM_PRODUCTS: ProductDef[] = [
  {
    slug: 'berk-membrane-standart-epp',
    image: 'berk-alem-membrane.png',
    price: 27_500,
    title: {
      ru: 'Berk Alem Membrane Стандарт ЭПП',
      uz: 'Berk Alem Membrane Standart EPP',
      en: 'Berk Alem Membrane Standard EPP',
      tg: 'Berk Alem Membrane Standart EPP',
      kk: 'Berk Alem Membrane Стандарт ЭПП',
    },
    shortDescription: {
      ru: 'Berk Alem Membrane Стандарт ЭПП — наплавляемый битумно-полимерный материал на полиэфирной основе для нижнего (подкладочного) слоя кровельного ковра и гидроизоляции строительных конструкций. Выпускается толщиной 3 и 4 мм. Срок службы — более 15 лет.',
      uz: "Berk Alem Membrane Standart EPP — poliefir asosli naplavlanadigan bitum-polimer material: tom gilamining pastki (taglik) qatlami va qurilish konstruksiyalarini gidroizolyatsiya qilish uchun. Qalinligi 3 va 4 mm. Xizmat muddati — 15 yildan ortiq.",
      en: 'Berk Alem Membrane Standard EPP is a torch-applied bitumen-polymer membrane on a polyester carrier for the bottom (underlay) layer of roofing and for waterproofing building structures. Available in 3 and 4 mm. Service life — over 15 years.',
      tg: 'Berk Alem Membrane Standart EPP — маводи битумӣ-полимерии гудохташаванда дар асоси полиэфир барои қабати поёнии (зерини) қолини бом ва гидроизолятсияи конструксияҳои сохтмонӣ. Ғафсӣ 3 ва 4 мм. Мӯҳлати хизмат — зиёда аз 15 сол.',
      kk: 'Berk Alem Membrane Стандарт ЭПП — шатыр кілемінің төменгі (астарлық) қабатына және құрылыс конструкцияларын гидрооқшаулауға арналған полиэфир негіздегі балқытып жабыстырылатын битум-полимерлі материал. Қалыңдығы 3 және 4 мм. Қызмет ету мерзімі — 15 жылдан астам.',
    },
    description: buildDescription(
      EPP_INTRO,
      EPP_USE,
      EPP_BASE,
      EPP_INSTALL,
      { ru: '25 рулонов', uz: '25 rulon', en: '25 rolls', tg: '25 рол', kk: '25 орам' },
      EPP_GRADES,
    ),
    specs: [
      ['thickness', '3 / 4', '3 / 4 мм'],
      ['Weight-kg-per-sq.m', '3.8 / 4.5', '4.5 / 5.3'],
      ['width', '1000', '1000 мм'],
      ['length', '10', '10 м'],
      ['area', '10', '10 м²'],
      ['tensile-strength-longitudinal', '700', '500'],
      ['tensile-strength-transverse', '700', '300'],
      ['elongation-at-break-min-percent', '31'],
      ['flexibility-temperature-r15', '0', '-15'],
      ['heat-resistance', '120', '70 °C'],
      ['waterproofness-0001mpa-72h', 'Абсолютная'],
      ['water-absorption', '1.4'],
      ['base-material', 'Полиэстер', 'Полиэстер'],
      ['protective-layer', 'Полимерная плёнка с двух сторон', 'Полиэтиленовая пленка'],
    ],
  },
  {
    slug: 'berk-membrane-standart-ekp',
    image: 'berk-alem-membrane.png',
    price: 33_000,
    title: {
      ru: 'Berk Alem Membrane Стандарт ЭКП',
      uz: 'Berk Alem Membrane Standart EKP',
      en: 'Berk Alem Membrane Standard EKP',
      tg: 'Berk Alem Membrane Standart EKP',
      kk: 'Berk Alem Membrane Стандарт ЭКП',
    },
    shortDescription: {
      ru: 'Berk Alem Membrane Стандарт ЭКП — наплавляемый битумно-полимерный материал с крупнозернистой сланцевой посыпкой для верхнего (накрывочного) слоя кровельного ковра. Подходит для новых кровель и ремонта старых. Толщина 3 и 4 мм, срок службы — более 15 лет.',
      uz: "Berk Alem Membrane Standart EKP — yirik donali slanets sepilmali naplavlanadigan bitum-polimer material: tom gilamining yuqori (qoplovchi) qatlami uchun. Yangi tomlar va eski tomlarni ta'mirlash uchun mos. Qalinligi 3 va 4 mm, xizmat muddati — 15 yildan ortiq.",
      en: 'Berk Alem Membrane Standard EKP is a torch-applied bitumen-polymer membrane with coarse slate granules for the top (cap) layer of roofing. Suitable for new roofs and repair of old ones. Thickness 3 and 4 mm, service life — over 15 years.',
      tg: 'Berk Alem Membrane Standart EKP — маводи битумӣ-полимерии гудохташаванда бо пошиши дағалдонаи сланетсӣ барои қабати болоии (пӯшонанда) қолини бом. Барои бомҳои нав ва таъмири бомҳои кӯҳна мувофиқ аст. Ғафсӣ 3 ва 4 мм, мӯҳлати хизмат — зиёда аз 15 сол.',
      kk: 'Berk Alem Membrane Стандарт ЭКП — шатыр кілемінің жоғарғы (жабын) қабатына арналған ірі түйіршікті тақтатас себіндісі бар балқытып жабыстырылатын битум-полимерлі материал. Жаңа шатырларға және ескі шатырларды жөндеуге жарамды. Қалыңдығы 3 және 4 мм, қызмет ету мерзімі — 15 жылдан астам.',
    },
    description: buildDescription(
      EKP_INTRO,
      EKP_USE,
      EKP_BASE,
      EKP_INSTALL,
      {
        ru: '20 или 25 рулонов в зависимости от массы 1 м²',
        uz: "1 m² massasiga qarab 20 yoki 25 rulon",
        en: '20 or 25 rolls (depending on weight per m²)',
        tg: '20 ё 25 рол вобаста ба вазни 1 м²',
        kk: '1 м² массасына байланысты 20 немесе 25 орам',
      },
      EKP_GRADES,
    ),
    specs: [
      ['thickness', '3 / 4', '3 / 4 мм'],
      ['Weight-kg-per-sq.m', '4.5 / 5.0', '4.5 / 5.3'],
      ['width', '1000', '1000 мм'],
      ['length', '10', '10 м'],
      ['area', '10', '10 м²'],
      ['tensile-strength-longitudinal', '700', '500'],
      ['tensile-strength-transverse', '700', '300'],
      ['elongation-at-break-min-percent', '31'],
      ['flexibility-temperature-r15', '-2', '-15'],
      ['heat-resistance', '120', '70 °C'],
      ['waterproofness-0001mpa-72h', 'Абсолютная'],
      ['water-absorption', '1.4'],
      ['granule-loss-g', '2'],
      ['base-material', 'Полиэстер', 'Полиэстер'],
      ['protective-layer', 'Крупнозернистая сланцевая посыпка', 'Гранулят (посыпка)'],
    ],
  },
]

/**
 * Berk Tera Premium: характеристики и техлист, по словам владельца, те же, что у
 * Berk Alem, поэтому основание, монтаж, хранение и марки берутся оттуда, а подача
 * своя. В текстах только цифры из техлиста — без обещаний «лучше, чем Стандарт».
 */
type PremiumTexts = { short: L10n; intro: L10n; benefits: L10n; use: L10n }

const BENEFITS_LABEL: L10n = {
  ru: 'Преимущества',
  uz: 'Afzalliklari',
  en: 'Advantages',
  tg: 'Афзалиятҳо',
  kk: 'Артықшылықтары',
}

const PREMIUM_EPP: PremiumTexts = {
  short: {
    ru: 'Berk Tera Premium ЭПП — наплавляемая битумно-полимерная гидроизоляция премиум-линейки Berk для нижнего слоя кровли и защиты строительных конструкций от воды. Полиэфирная основа выдерживает 700 Н на разрыв вдоль и поперёк рулона, теплостойкость — 120 °C. Толщина 3 и 4 мм, срок службы — более 15 лет.',
    uz: "Berk Tera Premium EPP — Berk premium liniyasining naplavlanadigan bitum-polimer gidroizolyatsiyasi: tomning pastki qatlami va qurilish konstruksiyalarini suvdan himoya qilish uchun. Poliefir asos rulon bo'ylab ham, ko'ndalangiga ham 700 N uzilish kuchiga bardosh beradi, issiqlikka chidamliligi — 120 °C. Qalinligi 3 va 4 mm, xizmat muddati — 15 yildan ortiq.",
    en: 'Berk Tera Premium EPP is a torch-applied bitumen-polymer membrane from the Berk premium line for the bottom layer of roofing and for protecting building structures from water. The polyester carrier withstands 700 N in tension both along and across the roll, heat resistance is 120 °C. Thickness 3 and 4 mm, service life — over 15 years.',
    tg: 'Berk Tera Premium EPP — гидроизолятсияи битумӣ-полимерии гудохташаванда аз хатти премиуми Berk барои қабати поёнии бом ва ҳифзи конструксияҳои сохтмонӣ аз об. Асоси полиэфирӣ ҳам дар тӯл ва ҳам дар арзи рол ба қувваи канишии 700 Н тоб меорад, гармитобоварӣ — 120 °C. Ғафсӣ 3 ва 4 мм, мӯҳлати хизмат — зиёда аз 15 сол.',
    kk: 'Berk Tera Premium ЭПП — шатырдың төменгі қабатына және құрылыс конструкцияларын судан қорғауға арналған Berk премиум желісінің балқытып жабыстырылатын битум-полимерлі гидрооқшаулауы. Полиэфир негіз орамның бойымен де, көлденеңінен де 700 Н үзу күшіне төзеді, жылуға төзімділігі — 120 °C. Қалыңдығы 3 және 4 мм, қызмет ету мерзімі — 15 жылдан астам.',
  },
  intro: {
    ru: 'Berk Tera Premium ЭПП — материал премиум-линейки Berk для надёжного основания кровельного ковра. Прочное полиэфирное полотно с двух сторон покрыто модифицированным битумом и закрыто полимерной плёнкой: она не даёт рулону слипаться и быстро оплавляется при укладке.',
    uz: "Berk Tera Premium EPP — tom gilamining ishonchli asosi uchun Berk premium liniyasi materiali. Mustahkam poliefir polotno ikki tomondan modifikatsiyalangan bitum bilan qoplangan va polimer plyonka bilan yopilgan: u rulonning yopishib qolishiga yo'l qo'ymaydi va yotqizishda tez eriydi.",
    en: 'Berk Tera Premium EPP is a Berk premium-line material for a reliable roofing base. A strong polyester carrier is coated on both sides with modified bitumen and covered with polymer film, which keeps the roll from sticking and melts quickly during installation.',
    tg: 'Berk Tera Premium EPP — маводи хатти премиуми Berk барои асоси боэътимоди қолини бом. Матои мустаҳками полиэфирӣ аз ду тараф бо битуми модификатсияшуда рӯйпӯш ва бо плёнкаи полимерӣ пӯшонида шудааст: он намегузорад, ки рол часпад ва ҳангоми насб зуд гудохта мешавад.',
    kk: 'Berk Tera Premium ЭПП — шатыр кілемінің сенімді негізіне арналған Berk премиум желісінің материалы. Берік полиэфир полотно екі жағынан модификацияланған битуммен қапталып, полимер үлдірмен жабылған: ол орамның жабысып қалуына жол бермейді және төсеу кезінде тез балқиды.',
  },
  benefits: {
    ru: 'одинаковая прочность вдоль и поперёк рулона — 700 Н; удлинение при разрыве от 31 %, поэтому полотно тянется вслед за подвижками основания, а не рвётся; теплостойкость 120 °C — покрытие не сползает в летнюю жару; водопоглощение не более 1,4 % за сутки; срок службы — более 15 лет.',
    uz: "rulon bo'ylab va ko'ndalangiga bir xil mustahkamlik — 700 N; uzilishdagi cho'zilish 31 % dan, shuning uchun polotno asos siljiganda yirtilmay, cho'ziladi; issiqlikka chidamlilik 120 °C — qoplama yozgi jaziramada sirpanib tushmaydi; suv shimuvchanlik sutkasiga 1,4 % dan ko'p emas; xizmat muddati — 15 yildan ortiq.",
    en: 'equal strength along and across the roll — 700 N; elongation at break from 31%, so the membrane stretches with substrate movement instead of tearing; heat resistance of 120 °C — the covering does not slide in summer heat; water absorption of no more than 1.4% in 24 hours; service life — over 15 years.',
    tg: 'мустаҳкамии якхела дар тӯл ва арзи рол — 700 Н; дарозшавӣ ҳангоми канда шудан аз 31 %, бинобар ин матоъ ҳангоми ҷунбиши асос намедарад, балки кашида мешавад; гармитобоварӣ 120 °C — рӯйпӯш дар гармои тобистон намелағжад; обҷаббӣ дар як шабонарӯз на бештар аз 1,4 %; мӯҳлати хизмат — зиёда аз 15 сол.',
    kk: 'орамның бойымен және көлденеңінен бірдей беріктік — 700 Н; үзілу кезіндегі ұзаруы 31 %-дан, сондықтан негіз қозғалғанда полотно жыртылмай, созылады; жылуға төзімділігі 120 °C — жабын жазғы ыстықта сырғымайды; су сіңіруі тәулігіне 1,4 %-дан аспайды; қызмет ету мерзімі — 15 жылдан астам.',
  },
  use: {
    ru: 'нижний слой двухслойной кровли и гидроизоляция строительных конструкций на объектах, где к долговечности особые требования: жилые комплексы, торговые и общественные здания, производства, склады.',
    uz: "ikki qatlamli tomning pastki qatlami va uzoq muddat xizmat qilishi muhim bo'lgan obyektlarda qurilish konstruksiyalarini gidroizolyatsiya qilish: turar-joy majmualari, savdo va jamoat binolari, ishlab chiqarish korxonalari, omborlar.",
    en: 'bottom layer of a two-layer roof and waterproofing of building structures where durability matters most: residential complexes, retail and public buildings, factories, warehouses.',
    tg: 'қабати поёнии боми дуқабата ва гидроизолятсияи конструксияҳои сохтмонӣ дар объектҳое, ки дарозумрӣ аҳамияти махсус дорад: маҷмааҳои истиқоматӣ, биноҳои савдо ва ҷамъиятӣ, корхонаҳои истеҳсолӣ, анборҳо.',
    kk: 'екі қабатты шатырдың төменгі қабаты және ұзақ қызмет етуі ерекше маңызды нысандарда құрылыс конструкцияларын гидрооқшаулау: тұрғын үй кешендері, сауда және қоғамдық ғимараттар, өндіріс орындары, қоймалар.',
  },
}

const PREMIUM_EKP: PremiumTexts = {
  short: {
    ru: 'Berk Tera Premium ЭКП — наплавляемая битумно-полимерная гидроизоляция премиум-линейки Berk для верхнего слоя кровли. Сланцевая посыпка защищает покрытие от солнца, прочность на разрыв — 700 Н вдоль и поперёк рулона, теплостойкость — 120 °C. Толщина 3 и 4 мм, срок службы — более 15 лет.',
    uz: "Berk Tera Premium EKP — tomning yuqori qatlami uchun Berk premium liniyasining naplavlanadigan bitum-polimer gidroizolyatsiyasi. Slanets sepilma qoplamani quyoshdan himoya qiladi, uzilishga mustahkamligi rulon bo'ylab va ko'ndalangiga — 700 N, issiqlikka chidamliligi — 120 °C. Qalinligi 3 va 4 mm, xizmat muddati — 15 yildan ortiq.",
    en: 'Berk Tera Premium EKP is a torch-applied bitumen-polymer membrane from the Berk premium line for the top layer of roofing. Slate granules protect the covering from the sun, tensile strength is 700 N along and across the roll, heat resistance is 120 °C. Thickness 3 and 4 mm, service life — over 15 years.',
    tg: 'Berk Tera Premium EKP — гидроизолятсияи битумӣ-полимерии гудохташаванда аз хатти премиуми Berk барои қабати болоии бом. Пошиши сланетсӣ рӯйпӯшро аз офтоб ҳифз мекунад, мустаҳкамӣ ба канда шудан дар тӯл ва арзи рол — 700 Н, гармитобоварӣ — 120 °C. Ғафсӣ 3 ва 4 мм, мӯҳлати хизмат — зиёда аз 15 сол.',
    kk: 'Berk Tera Premium ЭКП — шатырдың жоғарғы қабатына арналған Berk премиум желісінің балқытып жабыстырылатын битум-полимерлі гидрооқшаулауы. Тақтатас себіндісі жабынды күннен қорғайды, үзілуге беріктігі орамның бойымен және көлденеңінен — 700 Н, жылуға төзімділігі — 120 °C. Қалыңдығы 3 және 4 мм, қызмет ету мерзімі — 15 жылдан астам.',
  },
  intro: {
    ru: 'Berk Tera Premium ЭКП — финишный слой кровли из премиум-линейки Berk. Прочная основа покрыта модифицированным битумом, а сверху — крупнозернистой сланцевой посыпкой: она закрывает битум от ультрафиолета и придаёт кровле аккуратный законченный вид.',
    uz: "Berk Tera Premium EKP — Berk premium liniyasidagi tomning yakuniy qatlami. Mustahkam asos modifikatsiyalangan bitum bilan, ustidan esa yirik donali slanets sepilma bilan qoplangan: u bitumni ultrabinafsha nurlardan to'sadi va tomga chiroyli, tugallangan ko'rinish beradi.",
    en: 'Berk Tera Premium EKP is the finishing roof layer from the Berk premium line. A strong carrier is coated with modified bitumen and topped with coarse slate granules, which shield the bitumen from UV radiation and give the roof a neat, finished look.',
    tg: 'Berk Tera Premium EKP — қабати ниҳоии бом аз хатти премиуми Berk. Асоси мустаҳкам бо битуми модификатсияшуда ва аз боло бо пошиши дағалдонаи сланетсӣ пӯшонида шудааст: он битумро аз нурҳои ултрабунафш ҳифз мекунад ва ба бом намуди зебову анҷомёфта медиҳад.',
    kk: 'Berk Tera Premium ЭКП — Berk премиум желісіндегі шатырдың соңғы қабаты. Берік негіз модификацияланған битуммен, ал үстінен ірі түйіршікті тақтатас себіндісімен қапталған: ол битумды ультракүлгін сәуледен қорғайды және шатырға ұқыпты, аяқталған көрініс береді.',
  },
  benefits: {
    ru: 'посыпка держится прочно — потеря не более 2 г при испытании; одинаковая прочность вдоль и поперёк рулона — 700 Н; удлинение при разрыве от 31 %, поэтому полотно тянется вслед за подвижками основания, а не рвётся; теплостойкость 120 °C — покрытие не сползает в летнюю жару; водопоглощение не более 1,4 % за сутки; срок службы — более 15 лет.',
    uz: "sepilma mustahkam ushlanadi — sinovda yo'qotilishi 2 g dan ko'p emas; rulon bo'ylab va ko'ndalangiga bir xil mustahkamlik — 700 N; uzilishdagi cho'zilish 31 % dan, shuning uchun polotno asos siljiganda yirtilmay, cho'ziladi; issiqlikka chidamlilik 120 °C — qoplama yozgi jaziramada sirpanib tushmaydi; suv shimuvchanlik sutkasiga 1,4 % dan ko'p emas; xizmat muddati — 15 yildan ortiq.",
    en: 'granules hold firmly — loss of no more than 2 g in testing; equal strength along and across the roll — 700 N; elongation at break from 31%, so the membrane stretches with substrate movement instead of tearing; heat resistance of 120 °C — the covering does not slide in summer heat; water absorption of no more than 1.4% in 24 hours; service life — over 15 years.',
    tg: 'пошиш мустаҳкам меистад — талаф ҳангоми санҷиш на бештар аз 2 г; мустаҳкамии якхела дар тӯл ва арзи рол — 700 Н; дарозшавӣ ҳангоми канда шудан аз 31 %, бинобар ин матоъ ҳангоми ҷунбиши асос намедарад, балки кашида мешавад; гармитобоварӣ 120 °C — рӯйпӯш дар гармои тобистон намелағжад; обҷаббӣ дар як шабонарӯз на бештар аз 1,4 %; мӯҳлати хизмат — зиёда аз 15 сол.',
    kk: 'себінді берік ұсталады — сынақ кезіндегі жоғалуы 2 г-нан аспайды; орамның бойымен және көлденеңінен бірдей беріктік — 700 Н; үзілу кезіндегі ұзаруы 31 %-дан, сондықтан негіз қозғалғанда полотно жыртылмай, созылады; жылуға төзімділігі 120 °C — жабын жазғы ыстықта сырғымайды; су сіңіруі тәулігіне 1,4 %-дан аспайды; қызмет ету мерзімі — 15 жылдан астам.',
  },
  use: {
    ru: 'верхний слой новых кровель и обновление старых покрытий на объектах, где важны и долговечность, и внешний вид: жилые комплексы, торговые и общественные здания, производства, склады.',
    uz: "uzoq xizmat qilishi ham, ko'rinishi ham muhim bo'lgan obyektlarda yangi tomlarning yuqori qatlami va eski qoplamalarni yangilash: turar-joy majmualari, savdo va jamoat binolari, ishlab chiqarish korxonalari, omborlar.",
    en: 'top layer of new roofs and renewal of old coverings where both durability and appearance matter: residential complexes, retail and public buildings, factories, warehouses.',
    tg: 'қабати болоии бомҳои нав ва навсозии рӯйпӯшҳои кӯҳна дар объектҳое, ки ҳам дарозумрӣ ва ҳам намуди зоҳирӣ муҳим аст: маҷмааҳои истиқоматӣ, биноҳои савдо ва ҷамъиятӣ, корхонаҳои истеҳсолӣ, анборҳо.',
    kk: 'ұзақ қызмет етуі де, сыртқы көрінісі де маңызды нысандарда жаңа шатырлардың жоғарғы қабаты және ескі жабындарды жаңарту: тұрғын үй кешендері, сауда және қоғамдық ғимараттар, өндіріс орындары, қоймалар.',
  },
}

const asTeraPremium = (p: ProductDef, slug: string, price: number, t: PremiumTexts): ProductDef => {
  const base = JSON.parse(
    JSON.stringify(p).replace(/Berk Alem Membrane (Стандарт|Standart|Standard)/g, 'Berk Tera Premium'),
  ) as ProductDef
  return {
    ...base,
    slug,
    price,
    image: 'berk-tera-premium.png',
    shortDescription: t.short,
    description: Object.fromEntries(
      LOCALES.map((l) => [
        l,
        [
          { label: null, body: t.intro[l] },
          { label: BENEFITS_LABEL[l], body: t.benefits[l] },
          { label: L(l).use, body: t.use[l] },
          // вступление и «Применение» заменены, остальные разделы общие с Berk Alem
          ...base.description[l].slice(2),
        ],
      ]),
    ) as ProductDef['description'],
  }
}

/** Порядок в массиве = порядок в категории. */
const PRODUCTS: ProductDef[] = [
  ...ALEM_PRODUCTS,
  asTeraPremium(ALEM_PRODUCTS[0], 'berk-tera-premium-epp', 28_500, PREMIUM_EPP),
  asTeraPremium(ALEM_PRODUCTS[1], 'berk-tera-premium-ekp', 35_000, PREMIUM_EKP),
]

// ── helpers ────────────────────────────────────────────────────────────────

const findOne = async (payload: Payload, collection: any, where: any) =>
  (await payload.find({ collection, where, limit: 1, depth: 0, draft: false })).docs[0] as any

const IMAGE_ALT: Record<string, string> = {
  'berk-alem-membrane.png': 'Berk Alem Membrane',
  'berk-tera-premium.png': 'Berk Tera Premium',
}

const ensureImage = async (payload: Payload, filename: string) =>
  (await findOne(payload, 'media', { filename: { equals: filename } })) ??
  (await payload.create({
    collection: 'media',
    data: { alt: IMAGE_ALT[filename] },
    filePath: path.join(DATA_DIR, filename),
  }))

/** Создаёт запись на ru и проставляет переводы остальных локалей. */
const upsertLocalized = async (
  payload: Payload,
  collection: any,
  existing: any,
  base: Record<string, unknown>,
  perLocale: (l: Locale) => Record<string, unknown>,
) => {
  const ru = { ...base, ...perLocale('ru') }
  const doc = existing
    ? await payload.update({ collection, id: existing.id, locale: 'ru', data: ru, context })
    : await payload.create({ collection, locale: 'ru', data: ru, context })
  for (const l of LOCALES.filter((x) => x !== 'ru')) {
    await payload.update({ collection, id: doc.id, locale: l, data: perLocale(l), context })
  }
  return doc as any
}

// ── run ────────────────────────────────────────────────────────────────────

const run = async () => {
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })

  const root = await findOne(payload, 'product-categories', { slug: { equals: ROOT_CATEGORY_SLUG } })
  if (!root) throw new Error(`Нет корневой категории ${ROOT_CATEGORY_SLUG}`)

  // Картинка категории включает баннер в шапке её страницы
  const categoryImage = await ensureImage(payload, 'berk-alem-membrane.png')

  // Подкатегория BERK — рядом с IZOMEMBRANE, ROOFIZOL и т. д.
  const category = await upsertLocalized(
    payload,
    'product-categories',
    await findOne(payload, 'product-categories', { slug: { equals: 'berk' } }),
    { slug: 'berk', parent: root.id, image: categoryImage.id, _status: 'published' },
    () => ({ title: 'BERK membrane', meta: { title: 'BERK membrane | MARJA' } }),
  )
  console.log(`category berk → id ${category.id}`)

  for (const [i, slug] of CATEGORY_ORDER.entries()) {
    const cat = await findOne(payload, 'product-categories', { slug: { equals: slug } })
    if (!cat) throw new Error(`Нет категории ${slug}`)
    await payload.update({
      collection: 'product-categories',
      id: cat.id,
      data: { sortOrder: i + 1 },
      context,
    })
  }

  const attrIdBySlug = new Map<string, number>()
  for (const a of NEW_ATTRIBUTES) {
    const doc = await upsertLocalized(
      payload,
      'attributes',
      await findOne(payload, 'attributes', { slug: { equals: a.slug } }),
      { slug: a.slug, type: a.type, unit: a.unit, group: PHYS_MECH_GROUP_ID, filterable: false },
      (l) => ({ name: a.name[l] }),
    )
    console.log(`attribute ${a.slug} → id ${doc.id}`)
  }
  const allAttrs = await payload.find({ collection: 'attributes', limit: 500, depth: 0 })
  for (const a of allAttrs.docs as any[]) attrIdBySlug.set(a.slug, a.id)

  const documentMediaIds: number[] = []
  for (const d of DOCUMENTS) {
    const filePath = path.join(DATA_DIR, d.pdf)
    const existing = await findOne(payload, 'media', { filename: { equals: d.pdf } })
    let file: any = existing
    if (!existing) {
      file = await payload.create({ collection: 'media', data: { alt: d.label.ru }, filePath })
    } else if (existing.filesize !== fs.statSync(filePath).size) {
      // в scripts/data/berk положили новую версию — заменяем файл под тем же именем
      file = await payload.update({
        collection: 'media',
        id: existing.id,
        data: {},
        filePath,
        overwriteExistingFiles: true,
        context,
      })
    }
    documentMediaIds.push(file.id)
    console.log(`document ${d.pdf} → id ${file.id}`)
  }

  const productIds: number[] = []
  for (const [index, p] of PRODUCTS.entries()) {
    const image = await ensureImage(payload, p.image)

    const specifications = p.specs.map(([slug, value, standardValue]) => {
      const attribute = attrIdBySlug.get(slug)
      if (!attribute) throw new Error(`Нет характеристики ${slug}`)
      return { attribute, value, standardValue: standardValue ?? null }
    })

    const existing = await findOne(payload, 'products', { slug: { equals: p.slug } })

    const doc = await upsertLocalized(
      payload,
      'products',
      existing,
      {
        slug: p.slug,
        generateSlug: false,
        categories: [category.id],
        heroImage: image.id,
        order: index + 1,
        // пустой список не пишем, чтобы не стереть заполненное в админке
        ...(specifications.length ? { specifications } : {}),
        price: p.price,
        priceFrom: true,
        priceOnRequest: false,
        priceUnit: 'm2',
        currency: 'UZS',
        inStock: true,
        publishedAt: existing?.publishedAt ?? new Date().toISOString(),
        _status: 'published',
      },
      (l) => ({
        title: p.title[l],
        shortDescription: p.shortDescription[l],
        description: richText(p.description[l]),
        standardLabel: STANDARD_LABEL[l],
        qualityNote: QUALITY_NOTE[l],
        warrantyNote: WARRANTY_NOTE[l],
        meta: { title: `${p.title[l]} | MARJA`, description: p.shortDescription[l].split('. ')[0].replace(/\.$/, '') + '.' },
      }),
    )

    productIds.push(doc.id)
    console.log(`product ${p.slug} → id ${doc.id}`)

    // documents — нелокализованный массив с локализованными подписями. Строки
    // создаются на ru, а остальные локали обновляют их по id: без id Payload
    // пересоздал бы строки и русские подписи пропали бы.
    const documentsFor = (l: Locale, rows: any[] | null) =>
      DOCUMENTS.map((d, i) => ({
        ...(rows?.[i]?.id ? { id: rows[i].id } : {}),
        category: d.category[l],
        files: [
          {
            ...(rows?.[i]?.files?.[0]?.id ? { id: rows[i].files[0].id } : {}),
            file: documentMediaIds[i],
            label: d.label[l],
          },
        ],
      }))
    const before: any = await payload.findByID({ collection: 'products', id: doc.id, depth: 0, locale: 'ru' })
    const ruSaved: any = await payload.update({
      collection: 'products',
      id: doc.id,
      locale: 'ru',
      context,
      data: { documents: documentsFor('ru', before.documents?.length ? before.documents : null) },
    })
    for (const l of LOCALES.filter((x) => x !== 'ru')) {
      await payload.update({
        collection: 'products',
        id: doc.id,
        locale: l,
        context,
        data: { documents: documentsFor(l, ruSaved.documents) },
      })
    }
  }

  // Товары Berk показываются друг у друга в «Похожих товарах»
  for (const [i, id] of productIds.entries()) {
    await payload.update({
      collection: 'products',
      id,
      data: { relatedProducts: productIds.filter((_, j) => j !== i) },
      context,
    })
  }

  console.log('Готово')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
