/*!
 * Сборка курса из уроков app/content/*.js. Уровни и язык описаны в
 * app/lang.js (window.CFG), этот файл подключается ПОСЛЕ content/ и lang.js.
 *
 * ФОРМАТ УРОКА (CONTENT.<id> = {...}). Тексты для ученика — парами {ru, kk}.
 *   id, n                     'a1', 1
 *   title, sub                {ru, kk}
 *   story  [ слайд ]          объяснение: гид говорит, на слайде слово или таблица
 *       { pose, say:{ru,kk}, show? }
 *       pose: hero | teach | listen | greet | happy | oops | bye
 *       show: { w:'Hola', hint:'ола' }                          одна фраза со звуком
 *             { pair:[['Hola','ола'], ['Adiós','адьос']] }      две-три фразы
 *             { grid:[['uno','уно',{ru,kk}], …] }               слова с переводом
 *             { table:[['yo','soy'], ['tú','eres'], …] }        спряжение, формы
 *             { sounds:true }                                   доска звуков урока
 *   sounds [ {l:'ñ', ex:'España', hint:'эспанья', name:{ru,kk}} ]  звуки и буквы
 *   cards  [ {id, w, hint, mean:{ru,kk}, ex?:{t, tr:{ru,kk}}} ]       слова урока
 *   dialog [ {who:'a'|'b'|'g', t:'¡[Hola|hola]!', tr:{ru,kk}} | {note:{ru,kk}} ]
 *           [слово|id карточки] — слово открывается карточкой
 *   tasks  [ задание ], у каждого why:{ru,kk}
 *       listen  {say:'Buenos días', o:['…','…','…','…'], a}       услышать и выбрать
 *       read    {w:'gracias', o:{ru:[…], kk:[…]}, a, q?}            что значит
 *       ask     {q:{ru,kk}, o:['…'], a, pose?}                      что сказать
 *       fill    {t:'Yo ___ de Almaty.', o:['soy','es','eres'], a, q?} вставить форму
 *       order   {tiles:['Me','llamo','Ana.'], q:{ru,kk}}            собрать фразу
 *   write  ['hola', 'gracias', …]  id карточек для диктанта (4–6 штук)
 *
 * Звук: всё, что на изучаемом языке, читается голосом. Если в app/audio.js
 * есть готовый mp3 для этой строки, играет он, иначе встроенный голос
 * браузера (speechSynthesis) на языке CFG.bcp.
 */
(function () {
  var CFG = window.CFG, CONTENT = window.CONTENT = window.CONTENT || {};
  window.LEVELS = CFG.levels;
  window.LESSONS_PER_LEVEL = 12;
  window.CHECKPOINTS = [3, 6, 9, 12];
  window.STEPS = ['read', 'words', 'write', 'task', 'text'];
  window.COURSE = {
    levels: CFG.levels.map(function (lv) {
      var pre = lv.id[0], out = [];
      for (var n = 1; n <= window.LESSONS_PER_LEVEL; n++) {
        var id = pre + n, c = CONTENT[id];
        if (!c) continue;
        out.push({
          id: id, n: n, title: c.title, sub: c.sub,
          story: c.story || [], sounds: c.sounds || null,
          cards: c.cards || [], dialog: c.dialog || [], tasks: c.tasks || [],
          write: c.write || []
        });
      }
      return {
        id: lv.id, code: lv.code, title: lv.title, titleKk: lv.titleKk,
        tagline: lv.tagline, taglineKk: lv.taglineKk,
        about: lv.about, aboutKk: lv.aboutKk, lessons: out
      };
    })
  };
})();
