import type { CountryCode, Lang } from './types';

export const LANGS: Record<Lang, string> = { uk: 'Українська', en: 'English', es: 'Español', fr: 'Français', pl: 'Polski', de: 'Deutsch', ru: 'Русский' };
export const LOCALE: Record<Lang, string> = { uk: 'uk-UA', en: 'en-US', es: 'es-MX', fr: 'fr-FR', pl: 'pl-PL', de: 'de-DE', ru: 'ru-RU' };
export const LANG_CODES = Object.keys(LANGS) as Lang[];

/** Названия на нескольких языках; недостающие берутся из английского. */
export type Names = Partial<Record<Lang, string>> & { en: string };
export const nameIn = (n: Names, lang: Lang) => n[lang] ?? n.en;

export type RegionGroup = 'europe' | 'americas' | 'asia';
export interface Country {
  name: Names;
  group: RegionGroup;
  region: string;     // код страны в TMDB (ISO 3166-1)
  lang: Lang;         // язык интерфейса по умолчанию
  streaming: boolean; // есть ли у TMDB данные о стримингах в стране
}

export const COUNTRIES: Record<CountryCode, Country> = {
  ua: { name: { en: 'Ukraine', fr: 'Ukraine', uk: 'Україна', es: 'Ucrania', pl: 'Ukraina', de: 'Ukraine', ru: 'Украина' }, group: 'europe', region: 'UA', lang: 'uk', streaming: true },
  pl: { name: { en: 'Poland', fr: 'Pologne', uk: 'Польща', es: 'Polonia', pl: 'Polska', de: 'Polen', ru: 'Польша' }, group: 'europe', region: 'PL', lang: 'pl', streaming: true },
  de: { name: { en: 'Germany', fr: 'Allemagne', uk: 'Німеччина', es: 'Alemania', pl: 'Niemcy', de: 'Deutschland', ru: 'Германия' }, group: 'europe', region: 'DE', lang: 'de', streaming: true },
  gb: { name: { en: 'United Kingdom', fr: 'Royaume-Uni', uk: 'Велика Британія', es: 'Reino Unido', pl: 'Wielka Brytania', de: 'Vereinigtes Königreich', ru: 'Великобритания' }, group: 'europe', region: 'GB', lang: 'en', streaming: true },
  fr: { name: { en: 'France', fr: 'France', uk: 'Франція', es: 'Francia', pl: 'Francja', de: 'Frankreich', ru: 'Франция' }, group: 'europe', region: 'FR', lang: 'fr', streaming: true },
  es: { name: { en: 'Spain', fr: 'Espagne', uk: 'Іспанія', es: 'España', pl: 'Hiszpania', de: 'Spanien', ru: 'Испания' }, group: 'europe', region: 'ES', lang: 'es', streaming: true },
  it: { name: { en: 'Italy', fr: 'Italie', uk: 'Італія', es: 'Italia', pl: 'Włochy', de: 'Italien', ru: 'Италия' }, group: 'europe', region: 'IT', lang: 'en', streaming: true },
  nl: { name: { en: 'Netherlands', fr: 'Pays-Bas', uk: 'Нідерланди', es: 'Países Bajos', pl: 'Holandia', de: 'Niederlande', ru: 'Нидерланды' }, group: 'europe', region: 'NL', lang: 'en', streaming: true },
  cz: { name: { en: 'Czechia', fr: 'Tchéquie', uk: 'Чехія', es: 'Chequia', pl: 'Czechy', de: 'Tschechien', ru: 'Чехия' }, group: 'europe', region: 'CZ', lang: 'en', streaming: true },
  ro: { name: { en: 'Romania', fr: 'Roumanie', uk: 'Румунія', es: 'Rumania', pl: 'Rumunia', de: 'Rumänien', ru: 'Румыния' }, group: 'europe', region: 'RO', lang: 'en', streaming: true },
  lt: { name: { en: 'Lithuania', fr: 'Lituanie', uk: 'Литва', es: 'Lituania', pl: 'Litwa', de: 'Litauen', ru: 'Литва' }, group: 'europe', region: 'LT', lang: 'en', streaming: true },
  lv: { name: { en: 'Latvia', fr: 'Lettonie', uk: 'Латвія', es: 'Letonia', pl: 'Łotwa', de: 'Lettland', ru: 'Латвия' }, group: 'europe', region: 'LV', lang: 'en', streaming: true },
  ee: { name: { en: 'Estonia', fr: 'Estonie', uk: 'Естонія', pl: 'Estonia', de: 'Estland', ru: 'Эстония' }, group: 'europe', region: 'EE', lang: 'en', streaming: true },
  md: { name: { en: 'Moldova', fr: 'Moldavie', uk: 'Молдова', es: 'Moldavia', pl: 'Mołdawia', de: 'Moldau', ru: 'Молдова' }, group: 'europe', region: 'MD', lang: 'en', streaming: false },
  by: { name: { en: 'Belarus', fr: 'Biélorussie', uk: 'Білорусь', es: 'Bielorrusia', pl: 'Białoruś', de: 'Belarus', ru: 'Беларусь' }, group: 'europe', region: 'BY', lang: 'ru', streaming: false },
  us: { name: { en: 'United States', fr: 'États-Unis', uk: 'США', es: 'Estados Unidos', pl: 'Stany Zjednoczone', de: 'Vereinigte Staaten', ru: 'США' }, group: 'americas', region: 'US', lang: 'en', streaming: true },
  mx: { name: { en: 'Mexico', fr: 'Mexique', uk: 'Мексика', es: 'México', pl: 'Meksyk', de: 'Mexiko', ru: 'Мексика' }, group: 'americas', region: 'MX', lang: 'es', streaming: true },
  ge: { name: { en: 'Georgia', fr: 'Géorgie', uk: 'Грузія', es: 'Georgia', pl: 'Gruzja', de: 'Georgien', ru: 'Грузия' }, group: 'asia', region: 'GE', lang: 'en', streaming: false },
  am: { name: { en: 'Armenia', fr: 'Arménie', uk: 'Вірменія', pl: 'Armenia', de: 'Armenien', ru: 'Армения' }, group: 'asia', region: 'AM', lang: 'ru', streaming: false },
  kz: { name: { en: 'Kazakhstan', fr: 'Kazakhstan', uk: 'Казахстан', es: 'Kazajistán', pl: 'Kazachstan', de: 'Kasachstan', ru: 'Казахстан' }, group: 'asia', region: 'KZ', lang: 'ru', streaming: false },
  uz: { name: { en: 'Uzbekistan', fr: 'Ouzbékistan', uk: 'Узбекистан', es: 'Uzbekistán', pl: 'Uzbekistan', de: 'Usbekistan', ru: 'Узбекистан' }, group: 'asia', region: 'UZ', lang: 'ru', streaming: false },
  kg: { name: { en: 'Kyrgyzstan', fr: 'Kirghizistan', uk: 'Киргизстан', es: 'Kirguistán', pl: 'Kirgistan', de: 'Kirgisistan', ru: 'Кыргызстан' }, group: 'asia', region: 'KG', lang: 'ru', streaming: false },
};

export const COUNTRY_CODES = Object.keys(COUNTRIES) as CountryCode[];

/*
 * «В стране» с предлогом и нужным падежом, для описаний в поиске («Що виходить в Україні»).
 * Где падеж не меняется (английский, испанский, немецкий почти везде), фраза собирается из названия.
 */
const IN: Partial<Record<Lang, Partial<Record<CountryCode, string>>>> = {
  uk: {
    ua: 'в Україні', pl: 'у Польщі', de: 'у Німеччині', gb: 'у Великій Британії', fr: 'у Франції', es: 'в Іспанії', it: 'в Італії',
    nl: 'у Нідерландах', cz: 'у Чехії', ro: 'у Румунії', lt: 'у Литві', lv: 'у Латвії', ee: 'в Естонії', md: 'у Молдові',
    by: 'у Білорусі', us: 'у США', mx: 'у Мексиці', ge: 'у Грузії', am: 'у Вірменії', kz: 'у Казахстані', uz: 'в Узбекистані', kg: 'у Киргизстані',
  },
  ru: {
    ua: 'в Украине', pl: 'в Польше', de: 'в Германии', gb: 'в Великобритании', fr: 'во Франции', es: 'в Испании', it: 'в Италии',
    nl: 'в Нидерландах', cz: 'в Чехии', ro: 'в Румынии', lt: 'в Литве', lv: 'в Латвии', ee: 'в Эстонии', md: 'в Молдове',
    by: 'в Беларуси', us: 'в США', mx: 'в Мексике', ge: 'в Грузии', am: 'в Армении', kz: 'в Казахстане', uz: 'в Узбекистане', kg: 'в Кыргызстане',
  },
  pl: {
    ua: 'w Ukrainie', pl: 'w Polsce', de: 'w Niemczech', gb: 'w Wielkiej Brytanii', fr: 'we Francji', es: 'w Hiszpanii', it: 'we Włoszech',
    nl: 'w Holandii', cz: 'w Czechach', ro: 'w Rumunii', lt: 'na Litwie', lv: 'na Łotwie', ee: 'w Estonii', md: 'w Mołdawii',
    by: 'na Białorusi', us: 'w Stanach Zjednoczonych', mx: 'w Meksyku', ge: 'w Gruzji', am: 'w Armenii', kz: 'w Kazachstanie', uz: 'w Uzbekistanie', kg: 'w Kirgistanie',
  },
  fr: {
    ua: 'en Ukraine', pl: 'en Pologne', de: 'en Allemagne', gb: 'au Royaume-Uni', fr: 'en France', es: 'en Espagne', it: 'en Italie',
    nl: 'aux Pays-Bas', cz: 'en Tchéquie', ro: 'en Roumanie', lt: 'en Lituanie', lv: 'en Lettonie', ee: 'en Estonie', md: 'en Moldavie',
    by: 'en Biélorussie', us: 'aux États-Unis', mx: 'au Mexique', ge: 'en Géorgie', am: 'en Arménie', kz: 'au Kazakhstan', uz: 'en Ouzbékistan', kg: 'au Kirghizistan',
  },
  en: { gb: 'in the United Kingdom', nl: 'in the Netherlands', us: 'in the United States' },
  de: { ua: 'in der Ukraine', gb: 'im Vereinigten Königreich', nl: 'in den Niederlanden', us: 'in den Vereinigten Staaten' },
};
const IN_PREFIX: Partial<Record<Lang, string>> = { en: 'in', es: 'en', de: 'in' };
export const inCountry = (code: CountryCode, lang: Lang) =>
  IN[lang]?.[code] ?? `${IN_PREFIX[lang] ?? IN_PREFIX.en} ${nameIn(COUNTRIES[code].name, lang)}`;

/*
 * На каких языках страницы страны идут в поиск: основной язык страны, английский и языки больших
 * групп жителей (русский в Украине, Балтии и на Кавказе, украинский в Польше, Германии и Чехии,
 * испанский в США). Остальные сочетания (украинский календарь Казахстана, испанский Грузии) для
 * посетителей работают как прежде, но закрыты от индекса: тысячи почти одинаковых страниц
 * поисковик принимает за шаблонный сайт.
 */
const EXTRA_LANGS: Partial<Record<CountryCode, Lang[]>> = {
  ua: ['ru'], pl: ['uk'], de: ['uk', 'ru'], cz: ['uk'], lt: ['ru'], lv: ['ru'], ee: ['ru'], md: ['ru'], ge: ['ru'], us: ['es'],
};
export const indexedLangs = (country: CountryCode): Lang[] =>
  [...new Set<Lang>([COUNTRIES[country].lang, 'en', ...(EXTRA_LANGS[country] ?? [])])];
export const isIndexed = (lang: Lang, country: CountryCode) => indexedLangs(country).includes(lang);

/** hreflang для одной страны: адрес на каждом языке из индекса и x-default — основной язык страны. */
export const hreflangs = (country: CountryCode, path: (l: Lang) => string) => ({
  ...Object.fromEntries(indexedLangs(country).map(l => [`${l}-${country.toUpperCase()}`, path(l)])),
  'x-default': path(COUNTRIES[country].lang),
});
/*
 * Главная страна языка: страница игры почти одинакова во всех странах, и поисковику предлагаем
 * один её адрес на язык. Иначе английская версия лежала бы в Google 11 раз, и Google сам выбирал
 * одну копию (Search Console, ноябрь 2026: 575 страниц «Google выбрал другой канонический адрес»).
 * У фильмов и сериалов даты и стриминги в каждой стране свои, их это не касается.
 */
export const HOME_COUNTRY: Record<Lang, CountryCode> = { en: 'us', ru: 'kz', uk: 'ua', es: 'es', fr: 'fr', de: 'de', pl: 'pl' };

export const GROUPS: RegionGroup[] = ['europe', 'americas', 'asia'];
export const isCountry = (v: unknown): v is CountryCode => typeof v === 'string' && v in COUNTRIES;
export const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in LANGS;

/**
 * Адрес картинки по размеру TMDB (w92…w1280). Картинки игр приходят как `igdb:cover:ID`
 * или `igdb:shot:ID`, для них подбираем ближайший размер IGDB.
 */
export const IMG = (path: string | null, size = 'w342') => {
  if (!path) return null;
  if (!path.startsWith('igdb:')) return `https://image.tmdb.org/t/p/${size}${path}`;
  const [, type, id] = path.split(':');
  const w = Number(size.slice(1)) || 342;
  const t = type === 'cover'
    ? (w <= 92 ? 'cover_small' : w <= 264 ? 'cover_big' : 'cover_big_2x')
    : (w <= 569 ? 'screenshot_med' : w <= 889 ? 'screenshot_big' : '1080p');
  // IGDB отдаёт WebP по тому же адресу: заметно легче JPEG
  return `https://images.igdb.com/igdb/image/upload/t_${t}/${id}.webp`;
};

/**
 * Набор размеров для srcset: браузер сам берёт картинку под ширину на экране и плотность пикселей.
 * Постеры TMDB — w185/w342/w500, обложки IGDB — 264/528, кадры TMDB — w300/w780/w1280, кадры IGDB — 569/889/1920.
 */
export const SRCSET = (path: string | null, kind: 'poster' | 'backdrop') => {
  if (!path) return undefined;
  const sizes: [string, number][] = path.startsWith('igdb:')
    ? (kind === 'poster' ? [['w264', 264], ['w528', 528]] : [['w569', 569], ['w889', 889], ['w1920', 1920]])
    : (kind === 'poster' ? [['w185', 185], ['w342', 342], ['w500', 500]] : [['w300', 300], ['w780', 780], ['w1280', 1280]]);
  return sizes.map(([size, w]) => `${IMG(path, size)} ${w}w`).join(', ');
};

/** Куки с выбором посетителя: proxy на «/» уводит по ним, а не по IP. */
export const PREF_COOKIE = 'premiero_loc';
