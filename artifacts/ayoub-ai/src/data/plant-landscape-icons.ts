type PlantIconIdentity = {
  nameAr?: string;
  nameEn?: string;
  scientificName?: string;
};

type PlantIconKind = 'tree' | 'palm' | 'conifer' | 'flowering' | 'grass' | 'cactus' | 'leaf';

const palette = [
  ['#2f6b4f', '#8fb58a', '#dcebd8'],
  ['#3b7047', '#9cbc78', '#e6f0d9'],
  ['#557b67', '#b3c99d', '#edf4e7'],
  ['#7b6c3e', '#c7ad68', '#f3ead0'],
  ['#8a5a9d', '#d3a8d8', '#f4e6f4'],
  ['#b34e6d', '#e0a1ae', '#f7e5e9'],
  ['#16858b', '#83c8bd', '#e0f3ef'],
] as const;

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) result = (result * 31 + value.charCodeAt(index)) >>> 0;
  return result;
}

function identityText(plant: PlantIconIdentity): string {
  return `${plant.nameAr || ''} ${plant.nameEn || ''} ${plant.scientificName || ''}`.toLocaleLowerCase();
}

function kindFor(text: string): PlantIconKind {
  if (/نخيل|نخلة|palm|phoenix|washingtonia|syagrus|chamaerops|dypsis/.test(text)) return 'palm';
  if (/سرو|صنوبر|أرز|تويا|cypress|conifer|pine|thuja|cedar|juniper|araucaria/.test(text)) return 'conifer';
  if (/نجيل|عشب|grass|turf|lawn/.test(text)) return 'grass';
  if (/صبار|عصاري|cactus|succulent|agave|aloe/.test(text)) return 'cactus';
  if (/ورد|زهرة|جهنمية|ياسمين|دفلى|كركديه|جاردينيا|hibiscus|rose|jasmine|bougainvillea|oleander|gardenia|flower/.test(text)) return 'flowering';
  if (/سرخس|ورقي|زينة ورقية|fern|foliage|philodendron|monstera|ficus/.test(text)) return 'leaf';
  return 'tree';
}

function art(kind: PlantIconKind, accent: string, leaf: string, flower: string, variant: number): string {
  const lean = variant % 2 ? 1 : -1;
  const canopyY = 25 + (variant % 4);
  const tree = `<path d="M31 53 C31 44 31 37 32 31" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><circle cx="23" cy="${canopyY + 5}" r="10" fill="${leaf}"/><circle cx="35" cy="${canopyY - 1}" r="13" fill="${accent}"/><circle cx="46" cy="${canopyY + 6}" r="10" fill="${leaf}"/>`;
  const palm = `<path d="M32 55 C31 45 34 36 34 27" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><path d="M34 29 C26 20 18 20 12 22 M34 29 C39 19 47 15 54 15 M34 29 C42 26 51 28 57 33 M34 29 C28 27 21 29 15 35 M34 29 C31 19 27 14 22 11" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`;
  const conifer = `<path d="M32 55 L32 42" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><path d="M32 9 L16 31 H23 L12 44 H25 L18 54 H46 L39 44 H52 L41 31 H48 Z" fill="${accent}"/><path d="M32 15 L25 30 H30 L24 40 H32" fill="none" stroke="${leaf}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`;
  const flowering = `<path d="M32 55 C31 46 32 38 32 32 M32 43 C24 38 19 34 16 28 M32 40 C39 35 44 31 48 25" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="27" r="7" fill="${leaf}"/><circle cx="48" cy="24" r="7" fill="${leaf}"/><circle cx="32" cy="30" r="8" fill="${leaf}"/><circle cx="16" cy="27" r="3" fill="${flower}"/><circle cx="48" cy="24" r="3" fill="${flower}"/><circle cx="32" cy="30" r="3" fill="${flower}"/>`;
  const grass = `<path d="M32 54 C24 43 18 33 18 21 M32 54 C31 39 33 27 38 14 M32 54 C39 42 47 34 52 24 M32 54 C27 41 25 32 26 22" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>`;
  const cactus = `<path d="M32 54 V25 C32 20 35 17 39 17 C43 17 46 20 46 25 V31 M32 37 H24 C20 37 18 34 18 30 V26" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round"/><circle cx="39" cy="18" r="3" fill="${flower}"/>`;
  const leafShape = `<path d="M30 54 C30 40 34 30 47 17 C47 35 39 46 30 54 Z" fill="${leaf}"/><path d="M30 54 C29 41 24 30 13 23 C14 39 21 49 30 54 Z" fill="${accent}"/><path d="M30 54 C31 42 34 31 44 21 M30 54 C28 42 24 32 16 26" fill="none" stroke="#ffffffaa" stroke-width="1.5"/>`;
  const illustration = kind === 'palm' ? palm : kind === 'conifer' ? conifer : kind === 'flowering' ? flowering : kind === 'grass' ? grass : kind === 'cactus' ? cactus : kind === 'leaf' ? leafShape : tree;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#f7faf6"/><circle cx="50" cy="14" r="8" fill="#ffffff99"/><g transform="rotate(${lean * (variant % 3)} 32 32)">${illustration}</g><path d="M17 57 H47" stroke="#d7e4d4" stroke-width="2" stroke-linecap="round"/></svg>`;
}

export function generatedPlantLandscapeIcon(plant: PlantIconIdentity): string {
  const text = identityText(plant);
  const index = hash(text);
  const [accent, leaf, background] = palette[index % palette.length];
  const svg = art(kindFor(text), accent, leaf, background, index);
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function plantLandscapeIcon(plant: PlantIconIdentity & { landscapeIcon?: string }): string {
  return plant.landscapeIcon || generatedPlantLandscapeIcon(plant);
}
