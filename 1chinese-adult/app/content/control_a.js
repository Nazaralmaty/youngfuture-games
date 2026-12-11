/* 1Chinese · Контроль уровня «Старт»: тесты недели и диктанты */
window.CONTROL_POINTS = window.CONTROL_POINTS || {};

/* Неделя 1: уроки a1–a3 */
CONTROL_POINTS.a3 = {
  test: [
    { q: '___好！我是阿斯兰。', qPy: '___ hǎo! Wǒ shì Āsīlán.', opts: ['您', '是', '吗'], optsPy: ['nín', 'shì', 'ma'], a: 0 },
    { q: '对不起！— 没___。', qPy: 'Duìbuqǐ! — Méi ___.', opts: ['客气', '关系', '好'], optsPy: ['kèqi', 'guānxi', 'hǎo'], a: 1 },
    { q: '谢谢！— 不___。', qPy: 'Xièxie! — Bú ___.', opts: ['关系', '号', '客气'], optsPy: ['guānxi', 'hào', 'kèqi'], a: 2 },
    { q: '您___？— 我姓王。', qPy: 'Nín ___? — Wǒ xìng Wáng.', opts: ['几', '贵姓', '多大'], optsPy: ['jǐ', 'guìxìng', 'duō dà'], a: 1 },
    { q: '阿斯兰是哈萨克斯坦人___？', qPy: 'Āsīlán shì Hāsàkèsītǎn rén ___?', opts: ['吗', '什么', '几'], optsPy: ['ma', 'shénme', 'jǐ'], a: 0 },
    { q: '王明不是哈萨克斯坦人，是___人。', qPy: 'Wáng Míng bú shì Hāsàkèsītǎn rén, shì ___ rén.', opts: ['哪国', '中国', '什么'], optsPy: ['nǎ guó', 'Zhōngguó', 'shénme'], a: 1 },
    { q: '您的电话号码是___？', qPy: 'Nín de diànhuà hàomǎ shì ___?', opts: ['多大', '几', '多少'], optsPy: ['duō dà', 'jǐ', 'duōshao'], a: 2 },
    { q: '您___大？', qPy: 'Nín ___ dà?', opts: ['几', '多', '什么'], optsPy: ['jǐ', 'duō', 'shénme'], a: 1 },
    { q: '我三十五___。', qPy: 'Wǒ sānshíwǔ ___.', opts: ['岁', '号', '个'], optsPy: ['suì', 'hào', 'gè'], a: 0 },
    { q: '我___王，叫王明。', qPy: 'Wǒ ___ Wáng, jiào Wáng Míng.', opts: ['是', '姓', '叫'], optsPy: ['shì', 'xìng', 'jiào'], a: 1 }
  ],
  dict: ['您好，我是阿斯兰。', '对不起！没关系。', '您叫什么名字？', '我是哈萨克斯坦人。', '您多大？我三十岁。'],
  dictPy: ['Nín hǎo, wǒ shì Āsīlán.', 'Duìbuqǐ! Méi guānxi.', 'Nín jiào shénme míngzi?', 'Wǒ shì Hāsàkèsītǎn rén.', 'Nín duō dà? Wǒ sānshí suì.']
};

/* Неделя 2: уроки a4–a6 */
CONTROL_POINTS.a6 = {
  test: [
    { q: '您做什么___？', qPy: 'Nín zuò shénme ___?', opts: ['公司', '工作', '经理'], optsPy: ['gōngsī', 'gōngzuò', 'jīnglǐ'], a: 1 },
    { q: '我___公司工作。', qPy: 'Wǒ ___ gōngsī gōngzuò.', opts: ['在', '是', '有'], optsPy: ['zài', 'shì', 'yǒu'], a: 0 },
    { q: '这是我___电话号码。', qPy: 'Zhè shì wǒ ___ diànhuà hàomǎ.', opts: ['是', '有', '的'], optsPy: ['shì', 'yǒu', 'de'], a: 2 },
    { q: '您家有___口人？', qPy: 'Nín jiā yǒu ___ kǒu rén?', opts: ['什么', '几', '哪'], optsPy: ['shénme', 'jǐ', 'nǎ'], a: 1 },
    { q: '我是经理，李娜___是经理。', qPy: 'Wǒ shì jīnglǐ, Lǐ Nà ___ shì jīnglǐ.', opts: ['和', '都', '也'], optsPy: ['hé', 'dōu', 'yě'], a: 2 },
    { q: '我___有哥哥。', qPy: 'Wǒ ___ yǒu gēge.', opts: ['没', '不', '很'], optsPy: ['méi', 'bù', 'hěn'], a: 0 },
    { q: '我们几点开会？— 下午三点___。', qPy: 'Wǒmen jǐ diǎn kāihuì? — Xiàwǔ sān diǎn ___.', opts: ['分', '号', '半'], optsPy: ['fēn', 'hào', 'bàn'], a: 2 },
    { q: '今天几月几___？', qPy: 'Jīntiān jǐ yuè jǐ ___?', opts: ['点', '号', '岁'], optsPy: ['diǎn', 'hào', 'suì'], a: 1 },
    { q: '明天是星期___？', qPy: 'Míngtiān shì xīngqī ___?', opts: ['什么', '多少', '几'], optsPy: ['shénme', 'duōshao', 'jǐ'], a: 2 },
    { q: '我___开会。', qPy: 'Wǒ ___ kāihuì.', opts: ['三点下午', '下午三点', '下午点三'], optsPy: ['sān diǎn xiàwǔ', 'xiàwǔ sān diǎn', 'xiàwǔ diǎn sān'], a: 1 }
  ],
  dict: ['我在公司工作。', '我家有四口人。', '王明是老师。', '明天上午九点开会。', '今天星期三。'],
  dictPy: ['Wǒ zài gōngsī gōngzuò.', 'Wǒ jiā yǒu sì kǒu rén.', 'Wáng Míng shì lǎoshī.', 'Míngtiān shàngwǔ jiǔ diǎn kāihuì.', 'Jīntiān xīngqīsān.']
};

/* Неделя 3: уроки a7–a9 */
CONTROL_POINTS.a9 = {
  test: [
    { q: '这个___钱？', qPy: 'Zhège ___ qián?', opts: ['多少', '几', '什么'], optsPy: ['duōshao', 'jǐ', 'shénme'], a: 0 },
    { q: '太贵___！', qPy: 'Tài guì ___!', opts: ['吗', '了', '呢'], optsPy: ['ma', 'le', 'ne'], a: 1 },
    { q: '我___这个。', qPy: 'Wǒ ___ zhège.', opts: ['要', '很', '在'], optsPy: ['yào', 'hěn', 'zài'], a: 0 },
    { q: '一共五十___。', qPy: 'Yígòng wǔshí ___.', opts: ['个', '块', '岁'], optsPy: ['gè', 'kuài', 'suì'], a: 1 },
    { q: '服务员，___单！', qPy: 'Fúwùyuán, ___ dān!', opts: ['卖', '要', '买'], optsPy: ['mài', 'yào', 'mǎi'], a: 2 },
    { q: '我想___茶。', qPy: 'Wǒ xiǎng ___ chá.', opts: ['吃', '喝', '坐'], optsPy: ['chī', 'hē', 'zuò'], a: 1 },
    { q: '地铁站在___？', qPy: 'Dìtiězhàn zài ___?', opts: ['哪儿', '什么', '几'], optsPy: ['nǎr', 'shénme', 'jǐ'], a: 0 },
    { q: '酒店在地铁站___。', qPy: 'Jiǔdiàn zài dìtiězhàn ___.', opts: ['这个', '前面', '那个'], optsPy: ['zhège', 'qiánmiàn', 'nàge'], a: 1 },
    { q: '这个菜很好___。', qPy: 'Zhège cài hěn hǎo ___.', opts: ['喝', '要', '吃'], optsPy: ['hē', 'yào', 'chī'], a: 2 },
    { q: '那___多少钱？', qPy: 'Nà ___ duōshao qián?', opts: ['个', '块', '口'], optsPy: ['gè', 'kuài', 'kǒu'], a: 0 }
  ],
  dict: ['这个多少钱？', '太贵了，能便宜一点吗？', '我想喝茶。', '服务员，买单！', '地铁站在哪儿？'],
  dictPy: ['Zhège duōshao qián?', 'Tài guì le, néng piányi yìdiǎn ma?', 'Wǒ xiǎng hē chá.', 'Fúwùyuán, mǎidān!', 'Dìtiězhàn zài nǎr?']
};

/* Неделя 4: уроки a10–a12 */
CONTROL_POINTS.a12 = {
  test: [
    { q: '我们___地铁去公司。', qPy: 'Wǒmen ___ dìtiě qù gōngsī.', opts: ['坐', '做', '在'], optsPy: ['zuò', 'zuò', 'zài'], a: 0 },
    { q: '去北京，您怎么___？— 坐飞机。', qPy: 'Qù Běijīng, nín zěnme ___? — Zuò fēijī.', opts: ['是', '去', '有'], optsPy: ['shì', 'qù', 'yǒu'], a: 1 },
    { q: '地铁站不远，很___。', qPy: 'Dìtiězhàn bù yuǎn, hěn ___.', opts: ['远', '冷', '近'], optsPy: ['yuǎn', 'lěng', 'jìn'], a: 2 },
    { q: '阿拉木图很冷，北京___？', qPy: 'Ālāmùtú hěn lěng, Běijīng ___?', opts: ['吗', '呢', '的'], optsPy: ['ma', 'ne', 'de'], a: 1 },
    { q: '今天很冷，___雪。', qPy: 'Jīntiān hěn lěng, ___ xuě.', opts: ['是', '很', '下'], optsPy: ['shì', 'hěn', 'xià'], a: 2 },
    { q: '我___看电影，也喜欢听音乐。', qPy: 'Wǒ ___ kàn diànyǐng, yě xǐhuan tīng yīnyuè.', opts: ['喜欢', '一起', '很'], optsPy: ['xǐhuan', 'yìqǐ', 'hěn'], a: 0 },
    { q: '您___打球吗？', qPy: 'Nín ___ dǎ qiú ma?', opts: ['是', '会', '很'], optsPy: ['shì', 'huì', 'hěn'], a: 1 },
    { q: '星期天我们___去吃饭，好吗？', qPy: 'Xīngqītiān wǒmen ___ qù chī fàn, hǎo ma?', opts: ['很', '和', '一起'], optsPy: ['hěn', 'hé', 'yìqǐ'], a: 2 },
    { q: '明天我要开会，不___去。', qPy: 'Míngtiān wǒ yào kāihuì, bù ___ qù.', opts: ['能', '很', '是'], optsPy: ['néng', 'hěn', 'shì'], a: 0 },
    { q: '师傅，我___地铁站。', qPy: 'Shīfu, wǒ ___ dìtiězhàn.', opts: ['坐', '是', '去'], optsPy: ['zuò', 'shì', 'qù'], a: 2 }
  ],
  dict: ['我坐地铁去公司。', '今天天气怎么样？', '阿拉木图很冷。', '我喜欢听音乐。', '周末我们一起看电影。'],
  dictPy: ['Wǒ zuò dìtiě qù gōngsī.', 'Jīntiān tiānqì zěnmeyàng?', 'Ālāmùtú hěn lěng.', 'Wǒ xǐhuan tīng yīnyuè.', 'Zhōumò wǒmen yìqǐ kàn diànyǐng.']
};

/* Итоговый тест уровня: уроки a1–a14 */
CONTROL_POINTS.a14 = {
  test: [
    { q: '您好！___您很高兴。', qPy: 'Nín hǎo! ___ nín hěn gāoxìng.', opts: ['名片', '认识', '欢迎'], optsPy: ['míngpiàn', 'rènshi', 'huānyíng'], a: 1 },
    { q: '___来阿斯塔纳！', qPy: '___ lái Āsītǎnà!', opts: ['欢迎', '认识', '名片'], optsPy: ['huānyíng', 'rènshi', 'míngpiàn'], a: 0 },
    { q: '我们加个微信___！', qPy: 'Wǒmen jiā ge Wēixìn ___!', opts: ['吗', '吧', '呢'], optsPy: ['ma', 'ba', 'ne'], a: 1 },
    { q: '我给您___电话。', qPy: 'Wǒ gěi nín ___ diànhuà.', opts: ['坐', '发', '打'], optsPy: ['zuò', 'fā', 'dǎ'], a: 2 },
    { q: '您是哪国人？— 我是哈萨克斯坦___。', qPy: 'Nín shì nǎ guó rén? — Wǒ shì Hāsàkèsītǎn ___.', opts: ['人', '国', '号'], optsPy: ['rén', 'guó', 'hào'], a: 0 },
    { q: '我在中国公司___。', qPy: 'Wǒ zài Zhōngguó gōngsī ___.', opts: ['经理', '工作', '名片'], optsPy: ['jīnglǐ', 'gōngzuò', 'míngpiàn'], a: 1 },
    { q: '我家有三___人。', qPy: 'Wǒ jiā yǒu sān ___ rén.', opts: ['号', '口', '岁'], optsPy: ['hào', 'kǒu', 'suì'], a: 1 },
    { q: '一共一百二十___。', qPy: 'Yígòng yìbǎi èrshí ___.', opts: ['块', '点', '岁'], optsPy: ['kuài', 'diǎn', 'suì'], a: 0 },
    { q: '我想___米饭。', qPy: 'Wǒ xiǎng ___ mǐfàn.', opts: ['喝', '坐', '吃'], optsPy: ['hē', 'zuò', 'chī'], a: 2 },
    { q: '地铁站在酒店___。', qPy: 'Dìtiězhàn zài jiǔdiàn ___.', opts: ['很', '旁边', '有'], optsPy: ['hěn', 'pángbiān', 'yǒu'], a: 1 },
    { q: '阿拉木图很远，我们坐___去。', qPy: 'Ālāmùtú hěn yuǎn, wǒmen zuò ___ qù.', opts: ['米饭', '名片', '飞机'], optsPy: ['mǐfàn', 'míngpiàn', 'fēijī'], a: 2 },
    { q: '明天阿拉木图___雪，很冷。', qPy: 'Míngtiān Ālāmùtú ___ xuě, hěn lěng.', opts: ['下', '是', '很'], optsPy: ['xià', 'shì', 'hěn'], a: 0 },
    { q: '您___说中文吗？', qPy: 'Nín ___ shuō Zhōngwén ma?', opts: ['会', '很', '和'], optsPy: ['huì', 'hěn', 'hé'], a: 0 },
    { q: '希望我们能___。', qPy: 'Xīwàng wǒmen néng ___.', opts: ['名片', '茶', '合作'], optsPy: ['míngpiàn', 'chá', 'hézuò'], a: 2 },
    { q: '下午三___开会。', qPy: 'Xiàwǔ sān ___ kāihuì.', opts: ['点', '号', '岁'], optsPy: ['diǎn', 'hào', 'suì'], a: 0 }
  ],
  dict: ['认识您很高兴。', '这是我的名片。', '欢迎来阿拉木图！', '我们加个微信吧。', '希望我们能合作。'],
  dictPy: ['Rènshi nín hěn gāoxìng.', 'Zhè shì wǒ de míngpiàn.', 'Huānyíng lái Ālāmùtú!', 'Wǒmen jiā ge Wēixìn ba.', 'Xīwàng wǒmen néng hézuò.']
};
