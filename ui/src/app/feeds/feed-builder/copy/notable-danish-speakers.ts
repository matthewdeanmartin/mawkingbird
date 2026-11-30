import { PageLanguage } from '../../../public-pages/focused-tools';
import { TopicCopy } from './topic-copy';

export const COPY: Partial<Record<PageLanguage, TopicCopy>> = {
  da: {
    title: 'Danske stemmer på Mastodon: 15 personer at følge',
    description:
      'Find forskere, forfattere, udviklere og andre offentlige stemmer, der skriver på dansk. Se deres opslag, og vælg, hvem du vil følge på Mastodon.',
    heading: 'Danske stemmer på Mastodon',
    listTitle: 'Danske stemmer',
    intro: [
      'Få mere dansk i dit feed med 15 personer, der deler viden, kultur, teknologi og samfundsdebat. Se deres profiler og opslag, og vælg dem, du har lyst til at følge.',
      'Mange skriver også på engelsk eller andre sprog. Åbn forhåndsvisningen for at få en fornemmelse af deres opslag, før du følger dem.',
    ],
    faq: [
      {
        q: 'Skal jeg have en konto?',
        a: 'Du kan læse profiler og se offentlige opslag uden en konto. Log ind med Mastodon for at følge personer eller samle dem på en liste.',
      },
      {
        q: 'Skriver alle kun på dansk?',
        a: 'Nej. Alle bruger dansk jævnligt, men flere skriver også på andre sprog. Det står ved deres profiler.',
      },
      {
        q: 'Hvordan foreslår jeg en person eller bliver fjernet?',
        a: 'Skriv til @mawkingbird@mastodon.social. Du kan foreslå personer med offentligt arbejde, som skriver på dansk, eller bede om at få din egen profil fjernet.',
      },
    ],
  },
};
