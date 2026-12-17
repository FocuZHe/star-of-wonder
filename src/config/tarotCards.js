/**
 * Nine Bespoke Collector Gilded-Relief Christmas Tarot Cards (I – IX).
 *
 * Ordered top-to-bottom on the Starlit Pine (`I` = highest near the Moravian Crown Star,
 * `IX` = lowest): Card I is always the Lunar Crescent Pendant ("伯利恒星"), followed by
 * the remaining eight heirloom ornaments descending gracefully in height order.
 *
 * `styleId` preserves each card's bespoke 3D ornament geometry & bespoke 2D+3D Tarot back.
 *
 * To assign real recipient names later, simply update `recipientName` on each card below
 * (or pass `?names=名字1,名字2,...` in the URL).
 */
export const TAROT_CARDS = [
  {
    index: 0,
    styleId: 6,
    roman: 'I',
    arcanaEn: 'THE NORTH STAR',
    arcanaZh: '伯利恒星',
    ornamentNameEn: 'Lunar Crescent Pendant',
    ornamentNameZh: '鎏金新月星辰坠',
    ornamentTeaser: '悬于松巅最近星穹的一弯拉丝鎏金新月，怀抱微光星钻，恰如冬夜长明的伯利恒之星。',
    recipientName: '致 · 赵慧君',
    blessingZh:
      '把这枚靠近星光的新月送给你，祝你圣诞快乐。\n忙完这段时间好好歇一歇，愿接下来的每个冬天，\n都像和你聊起天时一样，轻快、暖和、顺心。',
    blessingEn: 'This crescent near the starlight is for you—warm, lighthearted winters ahead.',
    studioSceneId: 'northstar',
    cardAccent: '#136B52',
  },
  {
    index: 1,
    styleId: 8,
    roman: 'II',
    arcanaEn: 'THE KEEPSAKE',
    arcanaZh: '星辰礼赞',
    ornamentNameEn: 'Starlight Crystal Hourglass',
    ornamentNameZh: '宫廷星尘沙漏坠',
    ornamentTeaser: '装满流动鎏金星沙的黄铜水晶沙漏，替你封存冬至星夜里最璀璨的一刻钟。',
    recipientName: '致 · 张贺祥',
    blessingZh: '这一年辛苦了，把这枚星尘沙漏送给你。\n新的一年别太赶路，愿好消息和好心情都落进你手里。',
    blessingEn: 'You’ve worked hard—slow down a little, and let every good thing come your way.',
    studioSceneId: 'keepsake',
    cardAccent: '#C79B46',
  },
  {
    index: 2,
    styleId: 1,
    roman: 'III',
    arcanaEn: 'THE SNOWGLOBE',
    arcanaZh: '雪境微光',
    ornamentNameEn: 'Crystal Snowflake Medallion',
    ornamentNameZh: '六瓣水晶雪花章',
    ornamentTeaser: '六重晶面雕琢的初雪星章，折射出玻璃穹顶内永不消融的静谧童话雪夜。',
    recipientName: '致 · 刘光宇',
    blessingZh: '外面再怎么忙乱，都希望你心里留着一片小雪境，\n累了就能歇口气，醒来时窗外依然温柔亮堂。',
    blessingEn: 'However busy the world gets, may a quiet, snow-lit corner always rest your heart.',
    studioSceneId: 'snowglobe',
    cardAccent: '#1B8B6C',
  },
  {
    index: 3,
    styleId: 0,
    roman: 'IV',
    arcanaEn: 'THE HEIRLOOM',
    arcanaZh: '珍藏之匣',
    ornamentNameEn: 'Fabergé Enamel Egg',
    ornamentNameZh: '法贝热金肋彩蛋',
    ornamentTeaser: '勃艮第珐琅与六道鎏金肋纹封存着壁炉暖火，轻启便能遇见为你留存的旧日珍藏。',
    recipientName: '致 · 李璐希',
    blessingZh: '把最暖的壁炉火光折进这张卡里送给你。\n愿接下来的日子热茶在手边，开心的小事多到装不下。',
    blessingEn: 'Folding a little hearth-warmth into this card—may warm tea and small joys stay.',
    studioSceneId: 'heirloom',
    cardAccent: '#9E2438',
  },
  {
    index: 4,
    styleId: 3,
    roman: 'V',
    arcanaEn: 'THE CARILLON',
    arcanaZh: '星铃清音',
    ornamentNameEn: 'Celestial Brass Armillary',
    ornamentNameZh: '星月黄铜浑天仪',
    ornamentTeaser: '三环交错的鎏金浑天仪铭刻着冬至星轨，拨动之间宛若极光下的清越银铃。',
    recipientName: '致 · 韩禹羲',
    blessingZh: '圣诞快乐！愿这一年攒下的烦心事，都随今晚钟声翻篇，\n往后日子轻盈顺遂，听见的尽是清脆的好消息。',
    blessingEn: 'Merry Christmas—may tonight’s clear chimes carry worries away and bring joy.',
    studioSceneId: 'carillon',
    cardAccent: '#1E7E66',
  },
  {
    index: 5,
    styleId: 7,
    roman: 'VI',
    arcanaEn: 'THE CATHEDRAL',
    arcanaZh: '玫瑰穹光',
    ornamentNameEn: 'Royal Holly Wreath',
    ornamentNameZh: '皇家冬青花环章',
    ornamentTeaser: '常青冬青叶与红玉浆果编织的迷你花环，封存着玫瑰花窗洒下的琥珀穹光。',
    recipientName: '致 · 陈育珊',
    blessingZh: '冬青在最冷的季节反而最精神，很适合送给你。\n愿你一直留着这份明朗和热乎劲儿，被温柔稳稳接住。',
    blessingEn: 'Holly shines brightest in midwinter—may you stay radiant, warm, and held close.',
    studioSceneId: 'cathedral',
    cardAccent: '#9A2538',
  },
  {
    index: 6,
    styleId: 2,
    roman: 'VII',
    arcanaEn: 'THE SANCTUARY',
    arcanaZh: '冬夜圣咏',
    ornamentNameEn: 'Victorian Candle Lantern',
    ornamentNameZh: '维多利亚烛火提灯',
    ornamentTeaser: '一盏摇曳着松木与琥珀微火的黄铜提灯，照亮雪夜教堂与冰湖拱桥的安稳归途。',
    recipientName: '致 · 劳睿敏',
    blessingZh: '挑了这盏小提灯送给你，不管来年走去哪、忙到多晚，\n都愿你脚下有光，心里踏实，转身就有温暖的地方。',
    blessingEn: 'A little lantern for you—wherever you go and however late, may warm light wait.',
    studioSceneId: 'sanctuary',
    cardAccent: '#C9933B',
  },
  {
    index: 7,
    styleId: 4,
    roman: 'VIII',
    arcanaEn: 'THE VOYAGER',
    arcanaZh: '乘星夜航',
    ornamentNameEn: 'Emerald Filigree Finial',
    ornamentNameZh: '翡翠金丝水滴坠',
    ornamentTeaser: '缠绕细金丝的翡翠晶坠，倒映着掠过极光与松林、向你奔赴而来的驯鹿雪橇。',
    recipientName: '致 · 蔡嘉浩',
    blessingZh: '祝你永远留着说走就走的勇气和那股少年气。\n新的一年去看更大的风景，想做的事都能痛快落地。',
    blessingEn: 'Keep your spark and courage for wider horizons—may every bold dream come true.',
    studioSceneId: 'sleigh',
    cardAccent: '#8F2134',
  },
  {
    index: 8,
    styleId: 5,
    roman: 'IX',
    arcanaEn: 'THE GRIMOIRE',
    arcanaZh: '鎏金秘典',
    ornamentNameEn: 'Baroque Golden Bell',
    ornamentNameZh: '巴洛克旋压金铃',
    ornamentTeaser: '一枚手工旋压黄铜与红晶铃舌制成的圣诞金铃，轻轻摇响便翻开暗夜童话新章。',
    recipientName: '致 · 张雅琦',
    blessingZh: '今年的故事就先告一段落啦，摇响这枚小金铃吧。\n新的一页按自己节奏慢慢写，不用迎合，自在最重要。',
    blessingEn: 'Ring this little bell for a fresh page—write the new year at your own easy pace.',
    studioSceneId: 'grimoire',
    cardAccent: '#B5893C',
  },
];

/**
 * Allows optional URL override `?names=Alice,Bob,...` while defaulting cleanly to TAROT_CARDS.
 */
export function resolveTarotCards() {
  const params = new URLSearchParams(window.location.search);
  const rawNames = params.get('names');
  const customNames = rawNames
    ? rawNames
        .split(',')
        .map((n) => n.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 24))
    : [];

  return TAROT_CARDS.map((card, i) => ({
    ...card,
    recipientName: customNames[i] ? `致 · ${customNames[i]}` : card.recipientName,
  }));
}
