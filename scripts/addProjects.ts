/**
 * Заводит новые карточки «Выполненные объекты» на всех 5 языках.
 * Чтобы добавить объект: фото положить в scripts/data/projects, запись — в PROJECTS.
 *
 * Объект ищется по русскому названию. Уже заведённые пропускаются, чтобы не затереть
 * правки из админки; перезаписать их из скрипта — UPDATE=1.
 *
 * Запуск: pnpm tsx scripts/addProjects.ts
 * На проде — с томом медиа и NODE_ENV=production, как у addBerkProducts.ts:
 * docker compose --profile migrate run --rm -e NODE_ENV=production \
 *   -v marja-website_media-uploads:/app/public/media migrate pnpm tsx scripts/addProjects.ts
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'

dotenv.config()

const UPDATE = process.env.UPDATE === '1'
const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'data/projects')

const TRANSLATIONS = ['uz', 'en', 'tg', 'kk'] as const
type L10n = Record<'ru' | (typeof TRANSLATIONS)[number], string>

type NewProject = {
  /** Меньше — выше на странице; при равном номере первым идёт более новый. */
  order: number
  title: L10n
  description: L10n
  /** Первое фото — обложка. */
  photos: string[]
  alt: string
}

const PROJECTS: NewProject[] = [
  {
    order: 12,
    title: {
      ru: 'GRIDCON ENERGY MCHJ',
      uz: 'GRIDCON ENERGY MChJ',
      en: 'GRIDCON ENERGY LLC',
      tg: 'GRIDCON ENERGY ҶДММ',
      kk: 'GRIDCON ENERGY ЖШС',
    },
    description: {
      ru: 'Поставка материала: БНД 60/90, Битумный праймер М/Т, ROOFIZOL ТПП 3 мм, БН 90/10, Рубероид, Битумная мастика гидроизоляционная М/Т',
      uz: 'Yetkazib berilgan material: BND 60/90, Bitumli praymer M/T, ROOFIZOL TPP 3 mm, BN 90/10, Ruberoid, Bitumli gidroizolyatsiya mastikasi M/T',
      en: 'Material supplied: BND 60/90, Bitumen primer M/T, ROOFIZOL TPP 3 mm, BN 90/10, Ruberoid, Bitumen waterproofing mastic M/T',
      tg: 'Маводи таъминшуда: БНД 60/90, Праймери битумӣ М/Т, ROOFIZOL ТПП 3 мм, БН 90/10, Рубероид, Мастикаи битумии гидроизолятсионӣ М/Т',
      kk: 'Жеткізілген материал: БНД 60/90, Битум праймері М/Т, ROOFIZOL ТПП 3 мм, БН 90/10, Рубероид, Битумды гидрооқшаулағыш мастика М/Т',
    },
    photos: ['gridcon-energy-1.jpg', 'gridcon-energy-2.jpg'],
    alt: 'GRIDCON ENERGY',
  },
  {
    order: 12,
    title: {
      ru: '"CHIMBOY TOWER" MCHJ',
      uz: '"CHIMBOY TOWER" MChJ',
      en: '"CHIMBOY TOWER" LLC',
      tg: '"CHIMBOY TOWER" ҶДММ',
      kk: '"CHIMBOY TOWER" ЖШС',
    },
    description: {
      ru: 'Поставка материала: Битумный праймер М/Т, IZOMEMBRANE ЭПП 3 мм',
      uz: 'Yetkazib berilgan material: Bitumli praymer M/T, IZOMEMBRANE EPP 3 mm',
      en: 'Material supplied: Bitumen primer M/T, IZOMEMBRANE EPP 3 mm',
      tg: 'Маводи таъминшуда: Праймери битумӣ М/Т, IZOMEMBRANE ЭПП 3 мм',
      kk: 'Жеткізілген материал: Битум праймері М/Т, IZOMEMBRANE ЭПП 3 мм',
    },
    photos: ['chimboy-tower-1.jpg'],
    alt: 'CHIMBOY TOWER',
  },
  {
    order: 12,
    title: {
      ru: '"LOS WATER" MCHJ',
      uz: '"LOS WATER" MChJ',
      en: '"LOS WATER" LLC',
      tg: '"LOS WATER" ҶДММ',
      kk: '"LOS WATER" ЖШС',
    },
    description: {
      ru: 'Поставка материала: Битумная мастика гидроизоляционная М/Т',
      uz: 'Yetkazib berilgan material: Bitumli gidroizolyatsiya mastikasi M/T',
      en: 'Material supplied: Bitumen waterproofing mastic M/T',
      tg: 'Маводи таъминшуда: Мастикаи битумии гидроизолятсионӣ М/Т',
      kk: 'Жеткізілген материал: Битумды гидрооқшаулағыш мастика М/Т',
    },
    photos: ['los-water-1.jpg'],
    alt: 'LOS WATER',
  },
  {
    order: 12,
    title: {
      ru: '"STROY TAMINOT" MCHJ',
      uz: '"STROY TAMINOT" MChJ',
      en: '"STROY TAMINOT" LLC',
      tg: '"STROY TAMINOT" ҶДММ',
      kk: '"STROY TAMINOT" ЖШС',
    },
    description: {
      ru: 'Поставка материала: ROOFIZOL ТПП 4 мм, ROOFIZOL ТПП 2 мм, Битумный праймер М/Т',
      uz: 'Yetkazib berilgan material: ROOFIZOL TPP 4 mm, ROOFIZOL TPP 2 mm, Bitumli praymer M/T',
      en: 'Material supplied: ROOFIZOL TPP 4 mm, ROOFIZOL TPP 2 mm, Bitumen primer M/T',
      tg: 'Маводи таъминшуда: ROOFIZOL ТПП 4 мм, ROOFIZOL ТПП 2 мм, Праймери битумӣ М/Т',
      kk: 'Жеткізілген материал: ROOFIZOL ТПП 4 мм, ROOFIZOL ТПП 2 мм, Битум праймері М/Т',
    },
    photos: ['stroy-taminot-1.jpg'],
    alt: 'STROY TAMINOT',
  },
  {
    order: 12,
    // UK — unitar korxona; юридическое название, не переводится
    title: {
      ru: '1-SON ENERGOMONTAJ POYEZDI UK',
      uz: '1-SON ENERGOMONTAJ POYEZDI UK',
      en: '1-SON ENERGOMONTAJ POYEZDI UK',
      tg: '1-SON ENERGOMONTAJ POYEZDI UK',
      kk: '1-SON ENERGOMONTAJ POYEZDI UK',
    },
    description: {
      ru: 'Поставка материала: БН 90/10',
      uz: 'Yetkazib berilgan material: BN 90/10',
      en: 'Material supplied: BN 90/10',
      tg: 'Маводи таъминшуда: БН 90/10',
      kk: 'Жеткізілген материал: БН 90/10',
    },
    photos: ['energomontaj-poyezdi-1.jpg'],
    alt: '1-SON ENERGOMONTAJ POYEZDI',
  },
  {
    order: 12,
    title: {
      ru: 'CHINOBOD QURILISH',
      uz: 'CHINOBOD QURILISH',
      en: 'CHINOBOD QURILISH',
      tg: 'CHINOBOD QURILISH',
      kk: 'CHINOBOD QURILISH',
    },
    description: {
      ru: 'Поставка материала: Битумный праймер М/Т, БН 90/10, Гидроизоляционный битумный материал изогам 3 мм на полимерной волокнистой основе «TÄZE MEMBRANE»',
      uz: 'Yetkazib berilgan material: Bitumli praymer M/T, BN 90/10, Polimer tolali asosdagi 3 mm li «TÄZE MEMBRANE» izogam bitumli gidroizolyatsiya materiali',
      en: 'Material supplied: Bitumen primer M/T, BN 90/10, “TÄZE MEMBRANE” isogam bitumen waterproofing material, 3 mm, on a polymer fibre base',
      tg: 'Маводи таъминшуда: Праймери битумӣ М/Т, БН 90/10, Маводи битумии гидроизолятсионии изогам 3 мм дар асоси нахи полимерӣ «TÄZE MEMBRANE»',
      kk: 'Жеткізілген материал: Битум праймері М/Т, БН 90/10, Полимер талшықты негіздегі 3 мм «TÄZE MEMBRANE» изогам битумды гидрооқшаулау материалы',
    },
    photos: ['chinobod-qurilish-1.jpg'],
    alt: 'CHINOBOD QURILISH',
  },
  {
    order: 12,
    title: {
      ru: '"INNOVABUILD" MCHJ',
      uz: '"INNOVABUILD" MChJ',
      en: '"INNOVABUILD" LLC',
      tg: '"INNOVABUILD" ҶДММ',
      kk: '"INNOVABUILD" ЖШС',
    },
    description: {
      ru: 'Поставка материала: IZOMEMBRANE ЭПП 3 мм',
      uz: 'Yetkazib berilgan material: IZOMEMBRANE EPP 3 mm',
      en: 'Material supplied: IZOMEMBRANE EPP 3 mm',
      tg: 'Маводи таъминшуда: IZOMEMBRANE ЭПП 3 мм',
      kk: 'Жеткізілген материал: IZOMEMBRANE ЭПП 3 мм',
    },
    photos: ['innovabuild-1.jpg'],
    alt: 'INNOVABUILD',
  },
  {
    order: 12,
    title: {
      ru: '"GOK-YAPI INSAAT" MCHJ',
      uz: '"GOK-YAPI INSAAT" MChJ',
      en: '"GOK-YAPI INSAAT" LLC',
      tg: '"GOK-YAPI INSAAT" ҶДММ',
      kk: '"GOK-YAPI INSAAT" ЖШС',
    },
    description: {
      ru: 'Поставка материала: IZOMEMBRANE ЭПП 3 мм',
      uz: 'Yetkazib berilgan material: IZOMEMBRANE EPP 3 mm',
      en: 'Material supplied: IZOMEMBRANE EPP 3 mm',
      tg: 'Маводи таъминшуда: IZOMEMBRANE ЭПП 3 мм',
      kk: 'Жеткізілген материал: IZOMEMBRANE ЭПП 3 мм',
    },
    photos: ['gok-yapi-insaat-1.jpg'],
    alt: 'GOK-YAPI INSAAT',
  },
]

const run = async () => {
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config })
  const context = { disableRevalidate: true }

  for (const p of PROJECTS) {
    const found = await payload.find({
      collection: 'projects',
      locale: 'ru',
      where: { title: { equals: p.title.ru } },
      limit: 1,
      depth: 0,
    })
    const existing = found.docs[0]
    if (existing && !UPDATE) {
      console.log(`пропуск: «${p.title.ru}» уже есть (id ${existing.id})`)
      continue
    }

    const gallery: number[] = []
    for (const filename of p.photos) {
      const media = await payload.find({
        collection: 'media',
        where: { filename: { equals: filename } },
        limit: 1,
        depth: 0,
      })
      const file =
        media.docs[0] ??
        (await payload.create({
          collection: 'media',
          data: { alt: p.alt },
          filePath: path.join(DATA_DIR, filename),
        }))
      gallery.push(file.id)
    }

    const data = {
      order: p.order,
      title: p.title.ru,
      description: p.description.ru,
      gallery,
      _status: 'published' as const,
    }
    const doc = existing
      ? await payload.update({ collection: 'projects', id: existing.id, locale: 'ru', data, context })
      : await payload.create({ collection: 'projects', locale: 'ru', data, context })

    for (const locale of TRANSLATIONS) {
      await payload.update({
        collection: 'projects',
        id: doc.id,
        locale,
        data: { title: p.title[locale], description: p.description[locale], _status: 'published' },
        context,
      })
    }
    console.log(`${existing ? 'обновлён' : 'создан'}: «${p.title.ru}» (id ${doc.id})`)
  }

  console.log('Готово')
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
