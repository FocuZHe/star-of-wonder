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
    recipientName: '致 · 挚友 I',
    blessingZh: '冬夜辽阔，总有一枚高悬松巅的清辉为你守望；纵然山海漫长，愿你循光而行，步履生风。',
    blessingEn: 'High above the winter pines, one steadfast star keeps watch over your quiet, luminous path.',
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
    recipientName: '致 · 挚友 II',
    blessingZh: '愿时光如琉璃漏沙般温柔慢行，落下的每一粒碎金微尘，都在来岁生出不期而遇的清欢。',
    blessingEn: 'May time drift softly as gilded stardust, gathering every fleeting moment into quiet wonder.',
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
    recipientName: '致 · 挚友 III',
    blessingZh: '纵使尘世霜雪漫天，愿你怀中仍留有一座澄澈雪境；松风入梦，四时微暖，灯火长明。',
    blessingEn: 'Though winter snows swirl wide without, may a hushed crystal sanctuary glow forever within.',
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
    recipientName: '致 · 挚友 IV',
    blessingZh: '愿炉火与松香常伴岁暮，将每个寻常冬夜，都细细酿作值得反复翻阅的闪光珍藏。',
    blessingEn: 'By cedar hearth and ember glow, may quiet winter evenings be kept as radiant heirlooms.',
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
    recipientName: '致 · 挚友 V',
    blessingZh: '愿新岁的讯息如雪夜远钟般清越澄明，所有喧嚣随初雪消融，只余风过松林的轻盈回响。',
    blessingEn: 'May every tiding ring clear as midnight chimes, melting care away into snow-hushed serenity.',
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
    recipientName: '致 · 挚友 VI',
    blessingZh: '愿你如雪下冬青般常青，如寒枝红果般炽热；在穹顶暖光里自在丰盈，岁岁得偿所愿。',
    blessingEn: 'Evergreen as winter holly and warm as crimson berries, may grace and quiet joy fill your hall.',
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
    recipientName: '致 · 挚友 VII',
    blessingZh: '愿你在每个披星戴月奔赴远方的冬夜，抬眼便见一盏为你守候的暖灯，照彻归途与黎明。',
    blessingEn: 'Through every frost-lit mile you travel, may a golden lantern wait softly to guide you home.',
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
    recipientName: '致 · 挚友 VIII',
    blessingZh: '愿你永远怀抱乘风揽月的赤诚与浪漫，所行之处极光垂落星河倾泻，所遇皆是人间温柔。',
    blessingEn: 'May you sail fearlessly beneath emerald auroras, met everywhere by wonder and gentle souls.',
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
    recipientName: '致 · 挚友 IX',
    blessingZh: '愿你将旧岁山海与风雪妥帖装订成册，再以从容与热爱轻启新岁扉页，写下尽兴舒展的诗章。',
    blessingEn: "Bind the past year's seasons with grace, and open tomorrow's gilded page in unhurried delight.",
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
