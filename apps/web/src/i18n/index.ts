import en from './en'
import zh from './zh'

export type Locale = 'en' | 'zh'
export const locales: Locale[] = ['en', 'zh']

const dicts = { en, zh } as const

export const getDictionary = (locale: Locale): Promise<typeof en> =>
  Promise.resolve(dicts[locale])

export type Dictionary = typeof en
