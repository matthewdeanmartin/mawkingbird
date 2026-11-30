import { PageLanguage } from '../../public-pages/focused-tools';
import { FEED_BUILDER_TOPICS, FeedTopic } from './feed-builder-registry';

/**
 * The communities hubs' two tiers: big categories in the left rail, topic
 * pages inside them.
 *
 * Categories are declared ahead of the topics that will fill them (Music
 * before there is a K-pop or a classical page), and the hub shows a category
 * only once at least one topic sits in it. Every topic must be filed: the
 * `Record<FeedTopic, …>` below stops a new topic in feed-builder-paths.json
 * from type-checking until it has a category, and feed-builder-categories.spec.ts
 * says so in words.
 *
 * Imported by the hub component only, which is lazy-loaded, so none of this
 * reaches the startup bundle.
 */
export const HUB_CATEGORIES = [
  'tech',
  'science',
  'society',
  'culture',
  'music',
  'games-and-sport',
  'nature',
  'home-and-garden',
  'food-and-drink',
  'international-regions',
] as const;

export type HubCategory = (typeof HUB_CATEGORIES)[number];

export const TOPIC_CATEGORY: Record<FeedTopic, HubCategory> = {
  photography: 'culture',
  'cooking-and-baking': 'food-and-drink',
  'history-and-archaeology': 'culture',
  'tabletop-roleplaying': 'games-and-sport',
  'linguistics-and-languages': 'science',
  'classical-music': 'music',
  'geology-and-earth-science': 'science',
  'sewing-and-textile-crafts': 'culture',
  'computing-and-open-source': 'tech',
  'arts-and-culture': 'culture',
  'literary-fiction': 'culture',
  'historical-fiction': 'culture',
  'mystery-and-crime': 'culture',
  'romance-books': 'culture',
  'dutch-politics': 'society',
  'ukrainian-culture': 'culture',
  'ukrainian-technology': 'tech',
  'dutch-culture': 'culture',
  'notable-danish-speakers': 'international-regions',
  vietnam: 'international-regions',
  malaysia: 'international-regions',
  bicycling: 'games-and-sport',
  running: 'games-and-sport',
  buddhism: 'society',
  'war-in-ukraine': 'society',
  uspol: 'society',
  'canadian-politics': 'society',
  'german-politics': 'society',
  dmv: 'society',
  retrocomputing: 'tech',
  'esp32-and-single-board-computers': 'tech',
  math: 'science',
  'space-and-astronomy': 'science',
  'science-fiction': 'culture',
  'gardening-and-houseplants': 'home-and-garden',
  'plant-based-living': 'food-and-drink',
};

/** Categories with at least one topic, in rail order, each with its topics in registry order. */
export function filledCategories(
  topics: readonly FeedTopic[] = FEED_BUILDER_TOPICS,
): { id: HubCategory; topics: FeedTopic[] }[] {
  return HUB_CATEGORIES.map((id) => ({
    id,
    topics: topics.filter((topic) => TOPIC_CATEGORY[topic] === id),
  })).filter((category) => category.topics.length > 0);
}

/** The words the hub's rail and language filter need, per hub language. */
export interface HubNavWords {
  categories: Record<HubCategory, string>;
  /** The rail's first entry: the compact list of every topic. */
  allTopics: string;
  /** Accessible name of the rail. */
  railLabel: string;
  /** The phone's button that opens the rail as a drawer, and the drawer's title. */
  openRail: string;
  closeRail: string;
  /** The language filter. */
  language: string;
  everyLanguage: string;
  /** Beside a topic shown in English because it has no page in the chosen language. */
  inEnglish: string;
}

const EN: HubNavWords = {
  categories: {
    'international-regions': 'International Regions',
    tech: 'Tech',
    science: 'Science',
    society: 'Society',
    culture: 'Arts and culture',
    music: 'Music',
    'games-and-sport': 'Games and sport',
    nature: 'Nature and animals',
    'home-and-garden': 'Home and garden',
    'food-and-drink': 'Food and drink',
  },
  allTopics: 'All topics',
  railLabel: 'Categories',
  openRail: 'Categories',
  closeRail: 'Close categories',
  language: 'Language',
  everyLanguage: 'Every language',
  inEnglish: 'in English',
};

export const HUB_NAV_WORDS: Partial<Record<PageLanguage, HubNavWords>> = {
  da: {
    categories: {
      'international-regions': 'Sprog og regioner',
      tech: 'Teknologi',
      science: 'Videnskab',
      society: 'Samfund',
      culture: 'Kunst og kultur',
      music: 'Musik',
      'games-and-sport': 'Spil og sport',
      nature: 'Natur og dyr',
      'home-and-garden': 'Hjem og have',
      'food-and-drink': 'Mad og drikke',
    },
    allTopics: 'Alle emner',
    railLabel: 'Kategorier',
    openRail: 'Kategorier',
    closeRail: 'Luk kategorier',
    language: 'Sprog',
    everyLanguage: 'Alle sprog',
    inEnglish: 'på engelsk',
  },
  el: {
    categories: {
      'international-regions': 'Διεθνείς περιοχές',
      tech: 'Τεχνολογία',
      science: 'Επιστήμη',
      society: 'Κοινωνία',
      culture: 'Τέχνες και πολιτισμός',
      music: 'Μουσική',
      'games-and-sport': 'Παιχνίδια και αθλητισμός',
      nature: 'Φύση και ζώα',
      'home-and-garden': 'Σπίτι και κήπος',
      'food-and-drink': 'Φαγητό και ποτό',
    },
    allTopics: 'Όλα τα θέματα',
    railLabel: 'Κατηγορίες',
    openRail: 'Κατηγορίες',
    closeRail: 'Κλείσιμο κατηγοριών',
    language: 'Γλώσσα',
    everyLanguage: 'Όλες οι γλώσσες',
    inEnglish: 'στα αγγλικά',
  },
  hu: {
    categories: {
      'international-regions': 'Nemzetközi régiók',
      tech: 'Technológia',
      science: 'Tudomány',
      society: 'Társadalom',
      culture: 'Művészet és kultúra',
      music: 'Zene',
      'games-and-sport': 'Játék és sport',
      nature: 'Természet és állatok',
      'home-and-garden': 'Otthon és kert',
      'food-and-drink': 'Étel és ital',
    },
    allTopics: 'Minden téma',
    railLabel: 'Kategóriák',
    openRail: 'Kategóriák',
    closeRail: 'Kategóriák bezárása',
    language: 'Nyelv',
    everyLanguage: 'Minden nyelv',
    inEnglish: 'angolul',
  },
  lt: {
    categories: {
      'international-regions': 'Tarptautiniai regionai',
      tech: 'Technologijos',
      science: 'Mokslas',
      society: 'Visuomenė',
      culture: 'Menas ir kultūra',
      music: 'Muzika',
      'games-and-sport': 'Žaidimai ir sportas',
      nature: 'Gamta ir gyvūnai',
      'home-and-garden': 'Namai ir sodas',
      'food-and-drink': 'Maistas ir gėrimai',
    },
    allTopics: 'Visos temos',
    railLabel: 'Kategorijos',
    openRail: 'Kategorijos',
    closeRail: 'Užverti kategorijas',
    language: 'Kalba',
    everyLanguage: 'Visos kalbos',
    inEnglish: 'angliškai',
  },

  lv: {
    categories: {
      tech: 'Tehnoloģijas',
      science: 'Zinātne',
      society: 'Sabiedrība',
      culture: 'Māksla un kultūra',
      music: 'Mūzika',
      'games-and-sport': 'Spēles un sports',
      nature: 'Daba un dzīvnieki',
      'home-and-garden': 'Māja un dārzs',
      'food-and-drink': 'Ēdieni un dzērieni',
      'international-regions': 'Valodas un reģioni',
    },
    allTopics: 'Visas tēmas',
    railLabel: 'Kategorijas',
    openRail: 'Kategorijas',
    closeRail: 'Aizvērt kategorijas',
    language: 'Valoda',
    everyLanguage: 'Visas valodas',
    inEnglish: 'angliski',
  },
  en: EN,
  uk: {
    categories: {
      'international-regions': 'Регіони світу',
      tech: 'Технології',
      science: 'Наука',
      society: 'Суспільство',
      culture: 'Мистецтво й культура',
      music: 'Музика',
      'games-and-sport': 'Ігри та спорт',
      nature: 'Природа й тварини',
      'home-and-garden': 'Дім і сад',
      'food-and-drink': 'Їжа й напої',
    },
    allTopics: 'Усі теми',
    railLabel: 'Категорії',
    openRail: 'Категорії',
    closeRail: 'Закрити категорії',
    language: 'Мова',
    everyLanguage: 'Усі мови',
    inEnglish: 'англійською',
  },
  nl: {
    categories: {
      'international-regions': 'Regio’s wereldwijd',
      tech: 'Technologie',
      science: 'Wetenschap',
      society: 'Samenleving',
      culture: 'Kunst en cultuur',
      music: 'Muziek',
      'games-and-sport': 'Spellen en sport',
      nature: 'Natuur en dieren',
      'home-and-garden': 'Huis en tuin',
      'food-and-drink': 'Eten en drinken',
    },
    allTopics: 'Alle onderwerpen',
    railLabel: 'Categorieën',
    openRail: 'Categorieën',
    closeRail: 'Categorieën sluiten',
    language: 'Taal',
    everyLanguage: 'Alle talen',
    inEnglish: 'in het Engels',
  },
  vi: {
    categories: {
      'international-regions': 'Các khu vực trên thế giới',
      tech: 'Công nghệ',
      science: 'Khoa học',
      society: 'Xã hội',
      culture: 'Nghệ thuật và văn hóa',
      music: 'Âm nhạc',
      'games-and-sport': 'Trò chơi và thể thao',
      nature: 'Thiên nhiên và động vật',
      'home-and-garden': 'Nhà cửa và vườn',
      'food-and-drink': 'Ẩm thực',
    },
    allTopics: 'Mọi chủ đề',
    railLabel: 'Danh mục',
    openRail: 'Danh mục',
    closeRail: 'Đóng danh mục',
    language: 'Ngôn ngữ',
    everyLanguage: 'Mọi ngôn ngữ',
    inEnglish: 'bằng tiếng Anh',
  },
  ms: {
    categories: {
      'international-regions': 'Rantau antarabangsa',
      tech: 'Teknologi',
      science: 'Sains',
      society: 'Masyarakat',
      culture: 'Seni dan budaya',
      music: 'Muzik',
      'games-and-sport': 'Permainan dan sukan',
      nature: 'Alam dan haiwan',
      'home-and-garden': 'Rumah dan taman',
      'food-and-drink': 'Makanan dan minuman',
    },
    allTopics: 'Semua topik',
    railLabel: 'Kategori',
    openRail: 'Kategori',
    closeRail: 'Tutup kategori',
    language: 'Bahasa',
    everyLanguage: 'Semua bahasa',
    inEnglish: 'dalam bahasa Inggeris',
  },
  de: {
    categories: {
      'international-regions': 'Internationale Regionen',
      tech: 'Technik',
      science: 'Wissenschaft',
      society: 'Gesellschaft',
      culture: 'Kunst und Kultur',
      music: 'Musik',
      'games-and-sport': 'Spiele und Sport',
      nature: 'Natur und Tiere',
      'home-and-garden': 'Haus und Garten',
      'food-and-drink': 'Essen und Trinken',
    },
    allTopics: 'Alle Themen',
    railLabel: 'Kategorien',
    openRail: 'Kategorien',
    closeRail: 'Kategorien schließen',
    language: 'Sprache',
    everyLanguage: 'Alle Sprachen',
    inEnglish: 'auf Englisch',
  },
  fr: {
    categories: {
      'international-regions': 'Régions du monde',
      tech: 'Technologie',
      science: 'Sciences',
      society: 'Société',
      culture: 'Arts et culture',
      music: 'Musique',
      'games-and-sport': 'Jeux et sport',
      nature: 'Nature et animaux',
      'home-and-garden': 'Maison et jardin',
      'food-and-drink': 'Cuisine et boissons',
    },
    allTopics: 'Tous les sujets',
    railLabel: 'Catégories',
    openRail: 'Catégories',
    closeRail: 'Fermer les catégories',
    language: 'Langue',
    everyLanguage: 'Toutes les langues',
    inEnglish: 'en anglais',
  },
  es: {
    categories: {
      'international-regions': 'Regiones del mundo',
      tech: 'Tecnología',
      science: 'Ciencia',
      society: 'Sociedad',
      culture: 'Arte y cultura',
      music: 'Música',
      'games-and-sport': 'Juegos y deporte',
      nature: 'Naturaleza y animales',
      'home-and-garden': 'Casa y jardín',
      'food-and-drink': 'Comida y bebida',
    },
    allTopics: 'Todos los temas',
    railLabel: 'Categorías',
    openRail: 'Categorías',
    closeRail: 'Cerrar categorías',
    language: 'Idioma',
    everyLanguage: 'Todos los idiomas',
    inEnglish: 'en inglés',
  },
  it: {
    categories: {
      'international-regions': 'Regioni del mondo',
      tech: 'Tecnologia',
      science: 'Scienza',
      society: 'Società',
      culture: 'Arte e cultura',
      music: 'Musica',
      'games-and-sport': 'Giochi e sport',
      nature: 'Natura e animali',
      'home-and-garden': 'Casa e giardino',
      'food-and-drink': 'Cibo e bevande',
    },
    allTopics: 'Tutti gli argomenti',
    railLabel: 'Categorie',
    openRail: 'Categorie',
    closeRail: 'Chiudi le categorie',
    language: 'Lingua',
    everyLanguage: 'Tutte le lingue',
    inEnglish: 'in inglese',
  },
  ja: {
    categories: {
      'international-regions': '世界の地域',
      tech: 'テクノロジー',
      science: '科学',
      society: '社会',
      culture: 'アートとカルチャー',
      music: '音楽',
      'games-and-sport': 'ゲームとスポーツ',
      nature: '自然と動物',
      'home-and-garden': '住まいと庭',
      'food-and-drink': '食べ物と飲み物',
    },
    allTopics: 'すべてのトピック',
    railLabel: 'カテゴリー',
    openRail: 'カテゴリー',
    closeRail: 'カテゴリーを閉じる',
    language: '言語',
    everyLanguage: 'すべての言語',
    inEnglish: '英語',
  },
};

/** The hub words for `lang`, English when that hub has none yet. */
export function hubNavWordsFor(lang: string): HubNavWords {
  return HUB_NAV_WORDS[lang as PageLanguage] ?? EN;
}

/**
 * The first of the reader's languages that has topic pages, else English.
 * Matches on the primary subtag, so `de-AT` finds the German pages.
 */
export function preferredHubLanguage(
  browserLanguages: readonly string[],
  available: readonly string[],
): string {
  for (const tag of browserLanguages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (available.includes(primary)) return primary;
  }
  return 'en';
}
