export type ExperienceStep =
  | 'opening'
  | 'intro'
  | 'exp01'
  | 'exp02'
  | 'exp03'
  | 'exp04'
  | 'exp05'
  | 'exp06'
  | 'exp07'
  | 'voicenote'
  | 'rating';

export const STEP_ORDER: ExperienceStep[] = [
  'opening',
  'intro',
  'exp01',
  'exp02',
  'exp03',
  'exp04',
  'exp05',
  'exp06',
  'exp07',
  'voicenote',
  'rating',
];

export const STEP_META: Record<ExperienceStep, { num: string; label: string }> = {
  opening: { num: '00', label: 'Unlock' },
  intro: { num: '00', label: 'Celebration' },
  exp01: { num: '01', label: 'Your Universe' },
  exp02: { num: '02', label: 'Reminders' },
  exp03: { num: '03', label: 'The Gift' },
  exp04: { num: '04', label: 'Love Letter' },
  exp05: { num: '05', label: 'Remember When' },
  exp06: { num: '06', label: 'Make a Wish' },
  exp07: { num: '07', label: 'Finale' },
  voicenote: { num: '08', label: 'Voice Note' },
  rating: { num: '09', label: 'Your Review' },
};

export interface VoiceNoteMeta {
  title: string;
  note: string;
  mimeType: string;
  durationSec: number;
  chunkCount: number;
  updatedAt?: Date | null;
}

export interface VoiceNoteData extends VoiceNoteMeta {
  blobUrl: string;
}

export interface SiteContent {
  brandTitle: string;
  recipientName: string;
  openingLine1: string;
  openingLine2: string;
  openingButtonText: string;
  introHeadline: string;
  introSubheadline: string;
  introMessage: string;
  exp01Title: string;
  exp01Message: string;
  exp02Title: string;
  exp02Cards: string[];
  exp03Title: string;
  exp03Message: string;
  exp04Title: string;
  exp04Salutation: string;
  exp04LetterBody: string;
  exp04Closing: string;
  exp04SenderName: string;
  exp04IsPlaceholder: boolean;
  exp05Title: string;
  exp05Subtitle: string;
  exp06Title: string;
  exp06Prompt: string;
  exp06RevealMessage: string;
  exp07Headline: string;
  exp07Message: string;
  exp07Closing: string;
  ratingHeadline: string;
  ratingSubheadline: string;
  ratingThankYou: string;
  musicEnabled: boolean;
  musicUrl: string;
  musicTitle: string;
  isPublished: boolean;
}

export interface MemoryNote {
  id: string;
  title: string;
  message: string;
  dateLabel: string;
  order: number;
  createdAt?: Date | null;
  createdBy?: string;
}

export interface RatingSubmission {
  id: string;
  stars: number;
  feedback: string;
  createdAt: Date | null;
}

export const PLACEHOLDER_MEMORY_NOTES: MemoryNote[] = [
  {
    id: 'default-mem-1',
    title: 'Remember when you smiled and forgot the whole world?',
    dateLabel: 'Memory I · Replace in Admin',
    message:
      'Add your favorite inside joke, sweet moment, or late-night talk in the Admin Control Room — it will appear right here as a keepsake card.',
    order: 0,
  },
  {
    id: 'default-mem-2',
    title: 'Remember when we could not stop laughing?',
    dateLabel: 'Memory II · Replace in Admin',
    message:
      'Write the tiny details only the two of you know. Those are the moments that make her blush and grin from ear to ear.',
    order: 1,
  },
  {
    id: 'default-mem-3',
    title: 'Remember when I realized how lucky I am?',
    dateLabel: 'Memory III · Replace in Admin',
    message:
      'Tell her what she did or said that stole your heart all over again. As soon as you add your own memories in /admin, these placeholders vanish.',
    order: 2,
  },
];

export const DEFAULT_LETTER_PLACEHOLDER = `My dearest Asmat,

This envelope is holding space for Benjamin’s exact personal words to you.

Open /admin to write your own heartfelt birthday letter before sharing this link — once saved, your real words appear right behind this pink wax seal.`;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandTitle: 'HBD MY QUEEN (ASMAT)',
  recipientName: 'ASMAT',
  openingLine1: 'Benjamin wrapped a whole pink world just for you…',
  openingLine2: 'First, what is your boyfriend’s name?',
  openingButtonText: 'Unlock My Surprise',
  introHeadline: 'HAPPY BIRTHDAY, MY QUEEN',
  introSubheadline: 'Benjamin did this all for you, ASMAT',
  introMessage:
    'Today is not just another day — it is the day the sweetest, prettiest soul walked into this world. Benjamin wanted you smiling at every single step, feeling adored, and knowing how deeply you are loved.',
  exp01Title: 'A Pink World Made For You',
  exp01Message:
    'If Benjamin could design an entire galaxy from scratch, it would be painted in your favorite shade of pink, glowing with your laugh, your soft heart, and everything that makes you one in a million.',
  exp02Title: 'Little Reminders From Benjamin',
  exp02Cards: [
    'Your smile is literally Benjamin’s favorite sight in the whole world.',
    'You are sweeter, kinder, and more breathtaking than you realize.',
    'Every ordinary day turns brighter the second you walk into it.',
    'Never stop laughing — your joy is worth celebrating today and always.',
    'May every dream tucked inside your heart bloom beautifully this year.',
    'You deserve gentle love, big happiness, and all the pink roses in the world.',
  ],
  exp03Title: 'A Gift From Benjamin',
  exp03Message:
    'Some gifts cannot be tied in a ribbon. Some feelings cannot be bought. And some queens — like you — are completely priceless. Benjamin is the luckiest guy just to celebrate you.',
  exp04Title: 'Words From Benjamin’s Heart',
  exp04Salutation: 'My Dearest Asmat,',
  exp04LetterBody: '',
  exp04Closing: 'Forever cheering for your smile,',
  exp04SenderName: 'Benjamin',
  exp04IsPlaceholder: true,
  exp05Title: 'Remember When…',
  exp05Subtitle:
    'A little collection of favorite moments Benjamin keeps locked in his heart. Tap each note to open the memory.',
  exp06Title: 'Make a Birthday Wish',
  exp06Prompt: 'Close your eyes, make your sweetest wish, and let Benjamin cheer for it.',
  exp06RevealMessage:
    'May every single wish you just whispered find its way to you — with double the laughter, peace, and love.',
  exp07Headline: 'ASMAT, YOU ARE ONE OF A KIND.',
  exp07Message:
    'Benjamin built every glow, every petal, and every page just to see that gorgeous smile on your face. May your new year overflow with soft mornings, loud laughter, and endless love.',
  exp07Closing: 'HAPPY BIRTHDAY, MY QUEEN.',
  ratingHeadline: 'So, my Queen… how did Benjamin do?',
  ratingSubheadline: 'Did he manage to make you smile at every step of your birthday surprise?',
  ratingThankYou:
    'Your smile was the real gift Benjamin was hoping for. Happy Birthday, gorgeous — thank you for taking this little pink journey.',
  musicEnabled: true,
  musicUrl: '',
  musicTitle: 'Blush Rose Nocturne',
  isPublished: true,
};
