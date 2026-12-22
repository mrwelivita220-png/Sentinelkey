const LOWERCASE = 'abcdefghijkmnopqrstuvwxyz';
const UPPERCASE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*-_=+?.';

const LOWERCASE_FULL = 'abcdefghijklmnopqrstuvwxyz';
const UPPERCASE_FULL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS_FULL = '0123456789';

// Curated memorable word list (deduplicated defensively below).
const RAW_WORD_LIST = [
  'acorn', 'adobe', 'agate', 'alder', 'amber', 'anchor', 'anise', 'anvil',
  'apron', 'arbor', 'arch', 'arena', 'aspen', 'atlas', 'atoll', 'attic',
  'aurora', 'awning', 'badger', 'balcony', 'bamboo', 'banyan', 'barge', 'basalt',
  'basket', 'bayou', 'beacon', 'beaver', 'beech', 'bellow', 'beryl', 'birch',
  'bison', 'bistro', 'blossom', 'bobcat', 'boulder', 'bramble', 'breeze', 'bridge',
  'bridle', 'bronze', 'brook', 'buckeye', 'buffalo', 'bugle', 'burlap', 'button',
  'cabin', 'cactus', 'cairn', 'calico', 'camel', 'canary', 'candle', 'canyon',
  'canvas', 'capri', 'carafe', 'caribou', 'carver', 'cashew', 'castle', 'cavern',
  'cedar', 'celery', 'cellar', 'chalk', 'chalet', 'chime', 'cinder', 'cipher',
  'citadel', 'citrus', 'clasp', 'clay', 'cliff', 'clover', 'cobalt', 'cobble',
  'cocoon', 'comet', 'compass', 'condor', 'conifer', 'copper', 'coral', 'cornet',
  'corral', 'cosmos', 'cotton', 'cougar', 'cradle', 'crane', 'crater', 'crayon',
  'creek', 'crest', 'crisp', 'crocus', 'crystal', 'cupric', 'current', 'cypress',
  'dahlia', 'daisy', 'damask', 'dapple', 'darter', 'datum', 'deluge', 'denim',
  'desert', 'diadem', 'dimple', 'dipper', 'dolphin', 'dormer', 'dovecot', 'drift',
  'drumlin', 'dune', 'easel', 'ebony', 'echo', 'eddy', 'egret', 'elder',
  'ember', 'emerald', 'ermine', 'estuary', 'fable', 'falcon', 'fathom', 'feather',
  'fennel', 'fern', 'ferret', 'fiddle', 'field', 'finch', 'fjord', 'flannel',
  'flax', 'flicker', 'flint', 'flora', 'flute', 'foghorn', 'foliage', 'forest',
  'fossil', 'fountain', 'frigate', 'frost', 'gable', 'galley', 'gannet', 'garden',
  'garnet', 'gazelle', 'geyser', 'gibbon', 'ginger', 'glacier', 'glade', 'glen',
  'glider', 'goblet', 'gopher', 'gorse', 'granite', 'gravel', 'griffin', 'grotto',
  'grouse', 'grove', 'gull', 'gusto', 'gypsum', 'hamlet', 'harbor', 'harvest',
  'hawthorn', 'hazel', 'heather', 'hemlock', 'heron', 'hickory', 'hollow', 'horizon',
  'hornet', 'hurdle', 'ibex', 'icicle', 'iguana', 'impala', 'indigo', 'inlet',
  'island', 'ivory', 'ivy', 'jackal', 'jade', 'jaguar', 'jasper', 'javelina',
  'jigsaw', 'juniper', 'kale', 'kapok', 'kayak', 'kelp', 'kernel', 'kestrel',
  'kettle', 'kiln', 'kiosk', 'kite', 'kitten', 'koala', 'lagoon', 'larch',
  'lapis', 'lark', 'lasso', 'lantern', 'laurel', 'lava', 'ledger', 'legend',
  'lemon', 'lemur', 'lentil', 'lichen', 'lilac', 'limpet', 'linden', 'linen',
  'linnet', 'lizard', 'llama', 'loam', 'locket', 'locust', 'lodge', 'lofty',
  'logbook', 'lotus', 'lupine', 'lynx', 'magpie', 'magnet', 'mallow', 'mango',
  'mantle', 'maple', 'marble', 'marigold', 'marlin', 'marsh', 'marten', 'meadow',
  'medley', 'melon', 'mesa', 'meteor', 'mica', 'millpond', 'mimosa', 'minnow',
  'mirror', 'mitten', 'monarch', 'moose', 'moraine', 'mosaic', 'moss', 'motel',
  'moth', 'muffin', 'mulberry', 'murmur', 'muskrat', 'myrtle', 'narwhal', 'nebula',
  'nectar', 'needle', 'newt', 'nickel', 'nimbus', 'nomad', 'noodle', 'nutmeg',
  'oak', 'oasis', 'oatmeal', 'oboe', 'obsidian', 'ocelot', 'ochre', 'octave',
  'olive', 'onyx', 'opal', 'orange', 'orchard', 'orchid', 'oriole', 'osprey',
  'otter', 'oval', 'owlet', 'oxbow', 'oyster', 'paddle', 'pagoda', 'palace',
  'palmetto', 'panda', 'pansy', 'panther', 'papaya', 'parapet', 'parcel', 'parlor',
  'parsley', 'pastel', 'pasture', 'pebble', 'pecan', 'pelican', 'pendulum', 'peony',
  'pepper', 'perch', 'petal', 'petrel', 'pewter', 'phoenix', 'picnic', 'pigeon',
  'pillar', 'pine', 'pipit', 'plaid', 'planet', 'plinth', 'plover', 'plum',
  'plume', 'pod', 'pollen', 'pond', 'poplar', 'poppy', 'porch', 'portal',
  'possum', 'prairie', 'prism', 'puffin', 'pulsar', 'puma', 'pumpkin', 'pyramid',
  'quail', 'quarry', 'quartz', 'quince', 'quiver', 'quokka', 'rabbit', 'radish',
  'raft', 'raindrop', 'ramble', 'raptor', 'raven', 'redwood', 'reed', 'reef',
  'reindeer', 'relay', 'ribbon', 'ridge', 'ripple', 'river', 'robin', 'rocket',
  'roost', 'rowan', 'rubble', 'ruby', 'rudder', 'russet', 'saddle', 'saffron',
  'sage', 'sailor', 'salmon', 'salute', 'sandal', 'sapling', 'sapphire', 'satchel',
  'saturn', 'savanna', 'scarlet', 'schooner', 'scroll', 'seal', 'seaside', 'sedge',
  'sequoia', 'sesame', 'shadow', 'shallot', 'shard', 'shield', 'shimmer', 'shingle',
  'shrew', 'shrike', 'sienna', 'sierra', 'silver', 'siskin', 'sketch', 'skiff',
  'skylark', 'slate', 'sledge', 'sloop', 'smelt', 'snowdrop', 'socket', 'solstice',
  'sorrel', 'sparrow', 'spindle', 'spire', 'spool', 'spruce', 'squall', 'squirrel',
  'starling', 'starlight', 'steed', 'stem', 'steppe', 'stork', 'strait', 'strata',
  'stream', 'stucco', 'stylus', 'sumac', 'summit', 'sundial', 'sunset', 'swallow',
  'swan', 'swift', 'sycamore', 'tablet', 'talon', 'tamarack', 'tansy', 'tapir',
  'tartan', 'tassel', 'teak', 'teapot', 'teasel', 'temple', 'tern', 'terrace',
  'thicket', 'thistle', 'thrush', 'thyme', 'tiger', 'timber', 'tinder', 'topaz',
  'torrent', 'totem', 'toucan', 'tower', 'trefoil', 'trident', 'trillium', 'trowel',
  'tulip', 'tundra', 'turret', 'turtle', 'twig', 'umber', 'uplift', 'urchin',
  'valley', 'velvet', 'veranda', 'verbena', 'vernal', 'vessel', 'vesper', 'viola',
  'violet', 'vireo', 'voyager', 'walnut', 'walrus', 'warden', 'warbler', 'wattle',
  'weasel', 'willow', 'window', 'winter', 'wisteria', 'wombat', 'wren', 'yarrow',
  'yucca', 'zenith', 'zephyr', 'zinnia', 'zircon',
];

export const WORD_LIST: readonly string[] = Array.from(new Set(RAW_WORD_LIST));
export const WORD_LIST_SIZE = WORD_LIST.length;

/**
 * Unbiased integer sampling in [0, maxExclusive) using rejection sampling
 * backed exclusively by crypto.getRandomValues().
 */
export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0 || maxExclusive > 0x1_0000_0000) {
    throw new Error('Range must be a positive 32-bit integer');
  }
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || !cryptoObj.getRandomValues) {
    throw new Error('CSPRNG unavailable in this environment');
  }
  const range = 0x1_0000_0000;
  const limit = range - (range % maxExclusive);
  const buffer = new Uint32Array(1);
  let value = 0;
  do {
    cryptoObj.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % maxExclusive;
}

export interface RandomPasswordOptions {
  length: number;
  includeUpper: boolean;
  includeLower: boolean;
  includeDigits: boolean;
  includeSymbols: boolean;
  avoidAmbiguous: boolean;
}

export interface PassphraseOptions {
  wordCount: number;
  separator: '-' | '.' | '_' | ' ';
  capitalize: boolean;
  addNumber: boolean;
}

export interface EntropyDetails {
  entropyBits: number;
  description: string;
  selectionModel: string;
}

export function getRandomPasswordPoolSize(options: RandomPasswordOptions): number {
  const lowerSet = options.avoidAmbiguous ? LOWERCASE : LOWERCASE_FULL;
  const upperSet = options.avoidAmbiguous ? UPPERCASE : UPPERCASE_FULL;
  const digitSet = options.avoidAmbiguous ? DIGITS : DIGITS_FULL;

  let pool = 0;
  if (options.includeLower) pool += lowerSet.length;
  if (options.includeUpper) pool += upperSet.length;
  if (options.includeDigits) pool += digitSet.length;
  if (options.includeSymbols) pool += SYMBOLS.length;

  if (pool === 0) {
    pool = lowerSet.length + upperSet.length + digitSet.length;
  }
  return pool;
}

/**
 * Computes exact combinatorial entropy for a uniform random password drawn from
 * the configured character pool. Note: ensuring at least one character from each
 * enabled pool slightly constrains the space below L * log2(P), so this is labeled
 * as the nominal pool entropy upper bound.
 */
export function computeRandomPasswordEntropy(options: RandomPasswordOptions): EntropyDetails {
  const length = Math.min(48, Math.max(12, Math.round(options.length)));
  const poolSize = getRandomPasswordPoolSize(options);
  const entropyBits = Math.round(length * Math.log2(poolSize) * 10) / 10;

  return {
    entropyBits,
    selectionModel: `Uniform CSPRNG selection from ${poolSize} unique characters (Fisher-Yates shuffled)`,
    description: `${length} × log₂(${poolSize}) = ${entropyBits} bits nominal pool entropy`,
  };
}

/**
 * Exact combinatorial entropy matching generatePassphrase():
 *   - k distinct words chosen uniformly WITHOUT replacement from N unique words,
 *     where order matters:
 *       H_words = log₂(N × (N-1) × ... × (N-k+1)) = Σ_{i=0}^{k-1} log₂(N - i)
 *   - Optional random 2-digit number (10..99 => 90 choices) appended to 1 of k
 *     randomly selected positions:
 *       H_number = log₂(90) + log₂(k)
 *   - Capitalize applies deterministically to every word, adding 0 bits.
 */
export function computePassphraseEntropy(options: PassphraseOptions): EntropyDetails {
  const k = Math.min(8, Math.max(4, Math.round(options.wordCount)));
  const N = WORD_LIST_SIZE;

  let wordBits = 0;
  for (let i = 0; i < k; i++) {
    wordBits += Math.log2(N - i);
  }

  let numberBits = 0;
  if (options.addNumber) {
    numberBits = Math.log2(90) + Math.log2(k);
  }

  const entropyBits = Math.round((wordBits + numberBits) * 10) / 10;
  const formulaNote = options.addNumber
    ? `Σlog₂(${N}−i) + log₂(90) + log₂(${k}) = ${entropyBits} bits`
    : `Σlog₂(${N}−i) = ${entropyBits} bits`;

  return {
    entropyBits,
    selectionModel: `${k} distinct words without replacement (order matters) from N = ${N} unique words${
      options.addNumber ? ' + random 2-digit number (10–99) at random word' : ''
    }`,
    description: formulaNote,
  };
}

export function generateRandomPassword(options: RandomPasswordOptions): string {
  const length = Math.min(48, Math.max(12, Math.round(options.length)));
  const lowerSet = options.avoidAmbiguous ? LOWERCASE : LOWERCASE_FULL;
  const upperSet = options.avoidAmbiguous ? UPPERCASE : UPPERCASE_FULL;
  const digitSet = options.avoidAmbiguous ? DIGITS : DIGITS_FULL;

  const activePools: string[] = [];
  if (options.includeLower) activePools.push(lowerSet);
  if (options.includeUpper) activePools.push(upperSet);
  if (options.includeDigits) activePools.push(digitSet);
  if (options.includeSymbols) activePools.push(SYMBOLS);

  if (activePools.length === 0) {
    activePools.push(lowerSet, upperSet, digitSet);
  }

  const combinedPool = activePools.join('');
  const resultChars: string[] = [];

  // Ensure each selected pool contributes at least one character
  for (const pool of activePools) {
    resultChars.push(pool[secureRandomInt(pool.length)]);
  }

  while (resultChars.length < length) {
    resultChars.push(combinedPool[secureRandomInt(combinedPool.length)]);
  }

  // Fisher-Yates shuffle using unbiased CSPRNG sampling
  for (let i = resultChars.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const temp = resultChars[i];
    resultChars[i] = resultChars[j];
    resultChars[j] = temp;
  }

  return resultChars.join('');
}

export function generatePassphrase(options: PassphraseOptions): string {
  const count = Math.min(8, Math.max(4, Math.round(options.wordCount)));
  const chosen: string[] = [];
  const used = new Set<number>();

  while (chosen.length < count) {
    const idx = secureRandomInt(WORD_LIST.length);
    if (used.has(idx)) continue;
    used.add(idx);
    let word = WORD_LIST[idx];
    if (options.capitalize) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
    }
    chosen.push(word);
  }

  if (options.addNumber) {
    const num = secureRandomInt(90) + 10;
    const targetIdx = secureRandomInt(chosen.length);
    chosen[targetIdx] = `${chosen[targetIdx]}${num}`;
  }

  return chosen.join(options.separator);
}
