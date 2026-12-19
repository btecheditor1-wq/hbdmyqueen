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
  'rating',
];

export const STEP_META: Record<ExperienceStep, { num: string; label: string }> = {
  opening: { num: '00', label: 'Prologue' },
  intro: { num: '00', label: 'Celebration' },
  exp01: { num: '01', label: 'Your Universe' },
  exp02: { num: '02', label: 'Reminders' },
  exp03: { num: '03', label: 'The Gift' },
  exp04: { num: '04', label: 'The Letter' },
  exp05: { num: '05', label: 'Moments' },
  exp06: { num: '06', label: 'Make a Wish' },
  exp07: { num: '07', label: 'Finale' },
  rating: { num: '08', label: 'Your Note' },
};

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
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  isPublished: boolean;
}

export interface MemoryPhoto {
  id: string;
  imageUrl: string;
  caption: string;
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

export interface PlaceholderFrame {
  id: string;
  imageUrl: string;
  caption: string;
  dateLabel: string;
}

export const PLACEHOLDER_GALLERY_FRAMES: PlaceholderFrame[] = [
  {
    id: 'placeholder-1',
    imageUrl: '/src/assets/images/memory_rose_garden_1797712063200.jpg',
    caption: 'Grace blooms quietly wherever you walk.',
    dateLabel: 'Placeholder I · Replace in Admin',
  },
  {
    id: 'placeholder-2',
    imageUrl: '/src/assets/images/memory_twilight_lanterns_1797712063586.jpg',
    caption: 'May every quiet evening glow just like this.',
    dateLabel: 'Placeholder II · Replace in Admin',
  },
  {
    id: 'placeholder-3',
    imageUrl: '/src/assets/images/memory_rosegold_silk_1797712064060.jpg',
    caption: 'Rare, luminous, and effortlessly unforgettable.',
    dateLabel: 'Placeholder III · Replace in Admin',
  },
  {
    id: 'placeholder-4',
    imageUrl: '/src/assets/images/memory_starlight_bloom_1797712062947.jpg',
    caption: 'Soft light held gently beneath a quiet sky.',
    dateLabel: 'Placeholder IV · Replace in Admin',
  },
];

export const VELVET_BACKDROP_URL =
  '/src/assets/images/letter_velvet_backdrop_1797712064804.jpg';

export const DEFAULT_LETTER_PLACEHOLDER = `This envelope is waiting for the personal words you want ASMAT to remember forever.

Open the private Admin Control Room to write your own heartfelt birthday letter before sharing this link. Tell her what she means to you, recall a favorite memory, or wish her everything her heart dreams of for this new chapter.

The moment you save your letter in the Admin Panel, this placeholder will gracefully step aside so only your true words appear behind the wax seal.`;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandTitle: 'HBD MY QUEEN (ASMAT)',
  recipientName: 'ASMAT',
  openingLine1: 'Benjamin made a little pink universe just for you…',
  openingLine2: 'First, what is your boyfriend’s name?',
  openingButtonText: 'Unlock My Surprise',
  introHeadline: 'HAPPY BIRTHDAY, MY QUEEN',
  introSubheadline: 'Benjamin did this all for you, ASMAT',
  introMessage:
    'Today is not just another day — it is the day the sweetest, prettiest soul walked into this world. Benjamin wanted to make sure you smiled at every single step, felt endlessly adored, and never forgot how loved you truly are.',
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
  exp05Title: 'Your Beautiful Moments',
  exp05Subtitle:
    'Pretty frames glowing softly in blush light. Tap any frame to pause, smile, and admire it up close.',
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
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
  isPublished: true,
};
