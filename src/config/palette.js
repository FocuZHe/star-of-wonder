export const PALETTE = {
  obsidian: 0x040a09,
  midnightPine: 0x071a15,
  velvetEmerald: 0x0b2a20,
  emeraldGlow: 0x10b981,
  emeraldBright: 0x34d399,
  emeraldDeep: 0x0f5c45,
  champagneGold: 0xe8c57b,
  brightGold: 0xfff1cc,
  antiqueBronze: 0xa37a3a,
  warmAmber: 0xf59e0b,
  burgundyVelvet: 0x8e1b2b,
  burgundyBright: 0xc22b40,
  parchmentDark: 0x101c18,
  ivoryInk: 0xf6ebd2,
};

export const CHAPTERS = [
  {
    id: 'cover',
    index: 0,
    roman: 'PROLOGUE',
    titleEn: 'Nocturne of Noël',
    titleZh: '暗夜星辰圣诞书',
    hintDesktop: '轻点书封、按 Space / → 或向左轻挥，解封暗夜星光',
    hintMobile: '轻点或向左滑动，解封暗夜星光',
  },
  {
    id: 'aurora',
    index: 1,
    roman: 'CHAPTER I',
    titleEn: 'Nocturne of Aurora',
    titleZh: '极光乐章',
    hintDesktop: '滑动指尖或按 1–7 敲响浮空金铃 · 按 Space 奏响圣诞序曲 · ←/→ 翻页',
    hintMobile: '划过夜空织就极光，轻触浮空金铃奏响乐章',
  },
  {
    id: 'tree',
    index: 2,
    roman: 'CHAPTER II',
    titleEn: 'The Starlit Pine',
    titleZh: '掌中星河',
    hintDesktop: '按 Space（或握拳/张手）聚散星海 · 拖拽旋转 · 点挂饰或 Enter 摘取微诗',
    hintMobile: '双指撑合或点按钮聚散星海 · 拖拽旋转 · 轻触挂饰摘取微诗',
  },
  {
    id: 'gift',
    index: 3,
    roman: 'FINALE',
    titleEn: 'The Gilded Gift',
    titleZh: '星辰礼赞',
    hintDesktop: '点击礼盒、按 Space（或捏合拉开）解开金丝带 · 按 F 绽放礼花',
    hintMobile: '轻触礼盒解开星辰丝带 · 轻点夜空续放鎏金礼花',
  },
];

export const ORNAMENT_POEMS = [
  {
    numeral: 'I',
    titleEn: 'First Frost',
    titleZh: '初雪落星',
    poemZh: '「愿这个冬夜的所有微光，都恰好落在你抬头望见的地方。」',
    poemEn: 'May every quiet spark of winter gather right where you look up.',
  },
  {
    numeral: 'II',
    titleEn: 'Amber Hearth',
    titleZh: '壁炉余温',
    poemZh: '「外头风雪漫天时，总有一盏暖金色的灯为你留着余温。」',
    poemEn: 'When snow drifts deep outside, a warm gilded hearth waits for you.',
  },
  {
    numeral: 'III',
    titleEn: 'Emerald Aurora',
    titleZh: '松林极光',
    poemZh: '「穿过深邃暗夜与沉静松林，极光会在最意想不到的瞬间垂落。」',
    poemEn: 'Through quiet pines and midnight skies, the aurora bends down to greet you.',
  },
  {
    numeral: 'IV',
    titleEn: 'Gilded Chime',
    titleZh: '鎏金星铃',
    poemZh: '「轻轻一挥，旧岁的尘埃都化作八音盒里清澈的回响。」',
    poemEn: 'With a single wave, passing dust turns into crystalline winter chimes.',
  },
  {
    numeral: 'V',
    titleEn: 'North Star',
    titleZh: '伯利恒星',
    poemZh: '「新的一年，愿你所行之处自有星辰引路，满怀自由与惊奇。」',
    poemEn: 'May a bright star guide every new chapter ahead with wonder and grace.',
  },
];

export const DEFAULT_DEDICATION = {
  to: '致今夜抬头看星的你',
  toEn: 'To You, Beneath the Winter Stars',
  msg: '愿这本暗夜鎏金星辰书，为你点亮冬日最温柔的一隅。圣诞快乐，岁岁清欢，万事胜意。',
  msgEn: 'May golden starlight and emerald skies fill your winter nights with warmth and wonder. Merry Christmas.',
  from: 'Nocturne of Noël · MMXXVI',
};

export function parseCustomizationFromURL() {
  const params = new URLSearchParams(window.location.search);
  const sanitize = (value, maxLen) => {
    if (!value) return '';
    return value.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
  };

  const to = sanitize(params.get('to'), 36);
  const msg = sanitize(params.get('msg'), 160);
  const from = sanitize(params.get('from'), 42);
  const title = sanitize(params.get('title'), 36);

  return {
    isCustomized: Boolean(to || msg || from || title),
    to: to || DEFAULT_DEDICATION.to,
    toEn: to ? `For ${to}` : DEFAULT_DEDICATION.toEn,
    msg: msg || DEFAULT_DEDICATION.msg,
    msgEn: msg ? 'Merry Christmas & Happy Holidays' : DEFAULT_DEDICATION.msgEn,
    from: from || DEFAULT_DEDICATION.from,
    bookSubtitle: title || '暗夜星辰圣诞书',
  };
}
