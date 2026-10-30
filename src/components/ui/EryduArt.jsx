import {
  Award, Backpack, BookMarked, BookOpen, CalendarCheck, Check, Clapperboard,
  Compass, Crown, Download, Flag, Flame, Gamepad2, Gem, Gift, Globe,
  GraduationCap, Headphones, Heart, HeartCrack, HeartPulse, Lightbulb,
  Lock, LockOpen, Map, Medal, MessageCircle, Mic, Music, PartyPopper,
  Radio, Rocket, ScrollText, ShieldCheck, Snowflake, Sparkles, Star,
  Target, Trophy, Users, Volume2, WifiOff, Zap,
  Calculator, Dna, Microscope, FlaskConical, Brain, Ruler, Palette, Drama,
  Dumbbell, FileText, Bell, Monitor, Languages, Sun, Sprout,
} from 'lucide-react';

// A single consistent, vector-based icon family for Erydu on web and Flutter.
// Preserve the old component interface to update all existing consumers at once.
// Sidebars, bottom navigation, app bars and their actions are intentionally untouched.
const SYMBOLS = {
  heart: Heart, heart_shiny: HeartPulse, heart_empty: Heart,
  heart_broken: HeartCrack, gem: Gem, flame: Flame, freeze: Snowflake,
  star: Star, star_struck: Star, trophy: Trophy, medal: Medal,
  medal_gold: Medal, crown: Crown, award: Award, target: Target,
  lightning: Zap, sparkle: Sparkles, party: PartyPopper,
  book: BookOpen, book_open: BookOpen, book_blue: BookMarked,
  school: GraduationCap, microphone: Mic, headphone: Headphones,
  speaker: Volume2, radio: Radio, earth: Globe, bulb: Lightbulb,
  chat: MessageCircle, backpack: Backpack, compass: Compass,
  world_map: Map, joystick: Gamepad2, gift: Gift, lock: Lock,
  unlock: LockOpen, check: Check, shield: ShieldCheck, offline: WifiOff,
  download: Download, calendar: CalendarCheck, people: Users,
  flag: Flag, clapper: Clapperboard, music: Music, scroll: ScrollText,
  rocket: Rocket, calculator: Calculator, dna: Dna,
  microscope: Microscope, flask: FlaskConical, brain: Brain, ruler: Ruler,
  palette: Palette, drama: Drama, sports: Dumbbell, notes: FileText,
  bell: Bell, monitor: Monitor, languages: Languages, sun: Sun, sprout: Sprout,
};

const ACCENTS = {
  heart: '#e05269', heart_shiny: '#e05269', heart_broken: '#e05269',
  gem: '#168dc8', flame: '#e88a28', freeze: '#4295d1',
  star: '#e4a42a', trophy: '#d8a126', medal_gold: '#d8a126',
  crown: '#d8a126', lightning: '#e4a42a',
};

// For server-configured badge/course/quest icons: use semantic Lucide vectors,
// not OS-dependent emoji glyphs or bundled 3D art.
const EMOJI_SYMBOLS = {
  '❤️': 'heart', '♥️': 'heart', '💔': 'heart_broken',
  '🔥': 'flame', '💎': 'gem', '⭐': 'star', '🌟': 'star',
  '🏆': 'trophy', '🥇': 'medal_gold', '🥈': 'medal',
  '🥉': 'medal', '🎖️': 'medal', '👑': 'crown',
  '🎁': 'gift', '🎯': 'target', '⚡': 'lightning',
  '✨': 'sparkle', '🎉': 'party', '🚀': 'rocket',
  '📚': 'book_open', '📖': 'book_open', '📘': 'book_blue',
  '📕': 'book', '🎓': 'school', '🏫': 'school',
  '🧭': 'compass', '🗺️': 'world_map', '🌍': 'earth',
  '🌎': 'earth', '🌏': 'earth', '🌐': 'earth',
  '💡': 'bulb', '🔒': 'lock', '🔓': 'unlock',
  '✅': 'check', '✔️': 'check', '❄️': 'freeze',
  '🎮': 'joystick', '🎒': 'backpack', '🎤': 'microphone',
  '🎧': 'headphone', '💬': 'chat', '🎬': 'clapper',
  '🎵': 'music', '📜': 'scroll', '🏁': 'flag',
  '🚩': 'flag', '👥': 'people', '🤝': 'people', '🛡️': 'shield',
  '🧮': 'calculator', '🔢': 'calculator', '📐': 'ruler',
  '🧬': 'dna', '🔬': 'microscope', '🧪': 'flask',
  '⚗️': 'flask', '🧠': 'brain', '🎨': 'palette',
  '🎭': 'drama', '⚽': 'sports', '🏀': 'sports',
  '📝': 'notes', '✍️': 'notes', '📊': 'notes',
  '🔔': 'bell', '💻': 'monitor', '🗣️': 'languages',
  '☀️': 'sun', '🌱': 'sprout',
};

export function EryduArt({ name, size = 24, alt = '', className = '', color, strokeWidth = 2 }) {
  const Icon = SYMBOLS[name] ?? Sparkles;
  const resolvedColor = color ?? ACCENTS[name] ?? 'currentColor';
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      color={resolvedColor}
      aria-label={alt || undefined}
      aria-hidden={!alt}
      role={alt ? 'img' : undefined}
      className={`inline-block shrink-0 align-middle ${className}`}
    />
  );
}

export function EryduBadgeIcon({ emoji, size = 24, className = '', color }) {
  // Language flags are content and retain their actual Unicode identity.
  if (/^[\u{1F1E6}-\u{1F1FF}]{2}$/u.test(emoji || '')) {
    return <EryduEmoji emoji={emoji} size={size} className={className} />;
  }
  const name = EMOJI_SYMBOLS[emoji] ?? 'sparkle';
  return <EryduArt name={name} size={size} alt={emoji || ''} color={color} className={className} />;
}

// Genuine emoji in messages/reactions must remain Unicode so data, search and
// accessibility work. Use the operating-system flat glyph, never a 3D image.
export function EryduEmoji({ emoji, size = 24, className = '' }) {
  if (!emoji) return null;
  return (
    <span
      role="img"
      aria-label={emoji}
      className={`inline-flex shrink-0 items-center justify-center align-middle ${className}`}
      style={{ fontSize: size * 0.83, width: size, height: size, lineHeight: 1 }}
    >{emoji}</span>
  );
}
