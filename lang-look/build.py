#!/usr/bin/env python3
"""lang-look/build.py — раскладывает общий облик по пяти платформам 1*-adult.

    ~/ai-local/.venv/bin/python lang-look/build.py            всё, кроме картинок
    ~/ai-local/.venv/bin/python lang-look/build.py --img DIR  ещё и картинки из папки с исходниками FLUX

Пишет: app/look.css, app/look.js (копии), app/theme.css, app/world.js, шрифт родных слов,
иконки приложения, каркас загрузки и порядок скриптов в index.html, список файлов и версию в sw.js.
Править только lang-look/*, файлы в платформах перезаписываются."""
import sys, re, json, subprocess, time, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
from worlds import W, PEOPLE
HERE = Path(__file__).parent; ROOT = HERE.parent
ENGINE = Path.home() / '.claude/engine'
TMP = Path(tempfile.gettempdir())
LEVELS = {'chinese': ['a-hsk1', 'b-hsk2', 'c-hsk3', 'd-hsk4']}
NAMES = dict(field='--field', bg='--bg', card='--card', line='--line', track='--track', navy='--navy', on='--on-navy', pop='--pop', tint='--tint', glow='--glow',
             route='--route', onroute='--on-route', stamp='--stamp', land='--land', park='--park', water='--water', street='--street', dots='--dots', maptx='--maptx',
             stage1='--stage1', stage2='--stage2', shade='--shade', shade2='--shade2', accent='--accent', accentsoft='--accent-soft')


def tokens(c, dark):
    s = ''.join(f'{NAMES[k]}:{v};' for k, v in c.items())
    if dark: return s + '--casing:#00000055;--bank:rgba(0,0,0,.22);--shine:rgba(255,255,255,.07);--stampmix:normal;--tab-bg:color-mix(in srgb,var(--card) 78%,transparent);'
    return s + '--casing:#FFFFFF;--bank:rgba(255,255,255,.62);--shine:rgba(255,255,255,.75);--stampmix:multiply;--tab-bg:rgba(255,255,255,.78);'


def theme(name, w):
    font = w['font']; css = f'/* 1{name.capitalize()} · цвета и шрифт страны. Пишет lang-look/build.py из worlds.py. */\n'
    if font:
        css += "@font-face{font-family:'Native';src:url('../assets/fonts/native.woff') format('woff');font-display:swap;font-weight:100 900}\n"
        nat = f"--native:'Native','Golos Text',sans-serif;--native-w:{font[2]};--native-ls:{font[3]};"
    else:
        nat = "--native:'Songti SC','STSong','Noto Serif SC','Noto Serif CJK SC','Source Han Serif SC','PingFang SC',serif;--native-w:900;--native-ls:.02em;"
    d = tokens(w['dark'], 1); sky = '--on-sky:#FFFFFF;--glass:rgba(20,24,32,.26);--veil:rgba(0,0,0,.42);'
    return css + f':root{{{nat}{sky}{tokens(w["light"], 0)}}}\n@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{d}}}}}\n:root[data-theme="dark"]{{{d}}}\n'


def world(name, w):
    cities = []
    for c in w['cities']:
        o = {'n': c[0], 'ru': c[1], 'kk': c[2]}
        if len(c) > 3 and c[3]: o['py'] = c[3]
        if len(c) > 4: o['s'] = c[4]
        cities.append(o)
    return '/*! Города маршрута и приветствия. Пишет lang-look/build.py из worlds.py. */\nwindow.WORLD = ' + json.dumps(
        {'code': w['code'], 'brand': '1' + name.capitalize(), 'hi': w['hi'], 'hello': w['hello'], 'cities': cities}, ensure_ascii=False, indent=1) + ';\n'


def icon(size, w):
    """Знак 1English на цвете страны: точка и ножка из четвертей круга."""
    s = size * 4; f = s * .62 / 246; ox = s / 2 - 186 * f; oy = s / 2 - 209.5 * f
    P = lambda x, y: (ox + x * f, oy + y * f); B = lambda a, b, c, d: [*P(a, b), *P(c, d)]
    im = Image.new('RGB', (s, s), w['light']['navy']); d = ImageDraw.Draw(im); ink = w['light']['on']
    d.ellipse(B(186, 87, 245, 146), fill=w['light']['pop'])
    d.pieslice(B(127, 157, 245, 275), 270, 360, fill=ink)      # плечо
    d.pieslice(B(127, 98, 245, 216), 90, 180, fill=ink)        # хвост слева
    d.rectangle(B(186, 215, 245, 273), fill=ink)               # ножка
    d.pieslice(B(186, 214, 304, 332), 90, 180, fill=ink)       # закругление внизу
    return im.resize((size, size), Image.LANCZOS)


SK_CSS = (HERE / 'look.css').read_text().split('/* ── каркас загрузки')[1].split('/* ── вход')[0].split('*/', 1)[1]
KEYS = {'spanish': '1es', 'french': '1fr', 'german': '1de', 'italian': '1it', 'chinese': '1zh'}


def index(p, name, w):
    f = p / 'index.html'; s = f.read_text(); L, D = w['light'], w['dark']; own = 'zh' if name == 'chinese' else 'lessons'
    s = re.sub(r'<!--look-->.*?<!--/look-->\n?', '', s, flags=re.S)
    s = re.sub(r'\s*<link rel="stylesheet" href="app/[\w.-]+">', '', s)
    s = re.sub(r'\s*<script src="app/(world|look)\.js"></script>', '', s)
    s = s.replace('<link rel="icon" href="assets/logo.png">', '<link rel="icon" href="assets/icon-192.png">')
    s = re.sub(r'<meta name="theme-color"[^>]*>', f'<meta name="theme-color" content="{L["bg"]}">', s)
    crit = lambda c, d: f'--bg:{c["bg"]};--track:{c["track"]};--card:{c.get("card", "#FFFFFF")};--land:{c["land"]};--shine:rgba(255,255,255,{".07" if d else ".75"})'
    skjs = re.search(r'window\.SKELETON = function.*?\n};', (HERE / 'look.js').read_text(), re.S).group(0)
    head = ('<!--look--><style>/* каркас: виден, пока едут стили и уроки */\n'
            f':root{{--pad:20px;--ease:ease;{crit(L, 0)}}}@media (prefers-color-scheme:dark){{:root:not([data-theme="light"]){{{crit(D, 1)}}}}}:root[data-theme="dark"]{{{crit(D, 1)}}}\n'
            'body{margin:0;background:var(--bg)}*{box-sizing:border-box}.app{max-width:480px;margin:0 auto;min-height:100svh;display:flex;flex-direction:column}'
            '.view{flex:1;display:flex;flex-direction:column;padding:14px 20px 96px}' + re.sub(r'\n\s*', '', SK_CSS) + '</style><!--/look-->\n</head>')
    s = s.replace('</head>', head, 1)
    boot = ('<!--look--><script>\n' + skjs + '\n(function(){var s={};try{s=JSON.parse(localStorage.getItem("' + KEYS[name] + '.v1"))||{}}catch(e){}\n'
            'if(s.theme==="light"||s.theme==="dark")document.documentElement.setAttribute("data-theme",s.theme);\n'
            'var r=location.hash.replace(/^#\\/?/,"").split("/")[0];\n'
            'document.getElementById("view").innerHTML=SKELETON(!s.phone?"login":!s.level||r==="home"?"home":/^(lesson|check|review)$/.test(r)?"lesson":"lessons")})();\n</script>\n'
            + ''.join(f'  <link rel="stylesheet" href="app/{c}.css">\n' for c in ('style', own, 'theme', 'look')) + '<!--/look-->\n')
    s = re.sub(r'(<nav class="tabs off" id="tabs"></nav>\n)', lambda m: m.group(1) + boot, s)
    s = s.replace(f'  <script src="app/{own}.js"></script>', f'  <script src="app/world.js"></script>\n  <script src="app/look.js"></script>\n  <script src="app/{own}.js"></script>')
    f.write_text(s)


def worker(p, name, w):
    f = p / 'sw.js'; s = f.read_text(); code = re.search(r"VERSION = '(\w+)-", s).group(1)
    s = re.sub(r"VERSION = '[^']*'", f"VERSION = '{code}-{time.strftime('%Y-%m-%d-%H%M')}'", s)
    s = re.sub(r"\n  '\./(app/(look|theme|world)\.\w+|img/[^']*|assets/fonts/native[^']*|app/covers/[^']*|assets/logo[^']*)',?", '', s)
    add = ['app/theme.css', 'app/look.css', 'app/world.js', 'app/look.js'] + (['assets/fonts/native.woff'] if w['font'] else []) + \
          [f'img/{q.name}' for k in ('guide-*.webp', 'p-*.webp') for q in sorted((p / 'img').glob(k))]
    s = s.replace("  './app/style.css',", "  './app/style.css',\n" + '\n'.join(f"  './{a}'," for a in add))
    f.write_text(re.sub(r",\s*\];", "\n];", s))


def lift(src, dst_h, dst, square=False, tilt=0):
    """Вырезать предмет маской Apple Vision, подогнать по высоте."""
    if tilt:
        im = Image.open(src).convert('RGB'); src = TMP / 'langlook_tilt.png'
        im.rotate(tilt, Image.BICUBIC, fillcolor=im.getpixel((4, 4))).save(src)
    tmp = TMP / 'langlook_lift.png'
    subprocess.run(['/usr/local/bin/python3', str(ENGINE / 'lift.py'), str(src), str(tmp), '--soft', '1.2'], check=True, capture_output=True)
    im = Image.open(tmp).convert('RGBA'); im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8)))   # без светлой каймы фона
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    if square:
        q = max(im.size); c = Image.new('RGBA', (q, q)); c.paste(im, ((q - im.width) // 2, q - im.height)); im = c
    im.resize((round(im.width * dst_h / im.height), dst_h), Image.LANCZOS).save(dst, 'WEBP', quality=84, method=6)


def images(p, name, w, src):
    out = p / 'img'; out.mkdir(exist_ok=True); c = w['code']
    for pose in ('hero', 'teach', 'listen', 'greet', 'happy', 'oops', 'bye'):
        f = src / f'pose/{c}-{pose}.png'
        if f.exists(): lift(f, 640, out / f'guide-{pose}.webp')
    if (src / f'pose/{c}-hero.png').exists():        # лицо для меток и диалогов: квадрат вокруг головы
        g = Image.open(out / 'guide-hero.webp').convert('RGBA')
        bb = g.crop((0, 0, g.width, int(g.height * .42))).getchannel('A').getbbox(); cx = (bb[0] + bb[2]) // 2
        q = int(g.height * .60); sq = Image.new('RGBA', (q, q)); sq.paste(g, (q // 2 - cx, int(q * .05)))
        sq.resize((192, 192), Image.LANCZOS).save(out / 'guide-face.webp', 'WEBP', quality=86, method=6)
    for i in range(1, 9):
        f = src / f'city/{c}-{i}.png'
        if f.exists(): lift(f, 420, out / f'city-{i}.webp', square=True, tilt=-5 if (c, i) == ('it', 2) else 0)   # Пиза: FLUX рисует башню ровной
    jpg = dict(optimize=True, progressive=True)
    if (src / f'hero/{c}.png').exists(): Image.open(src / f'hero/{c}.png').convert('RGB').save(out / 'hero.jpg', quality=84, **jpg)
    for i in range(1, 5):
        f = src / f'bg/{c}-{i}.png'
        if f.exists(): Image.open(f).convert('RGB').save(out / f'bg-{i}.jpg', quality=80, **jpg)
    for i, lv in enumerate(LEVELS.get(name, ['a-start', 'b-base'])):
        f = src / f'cover2/{c}-{i + 1}.png'
        if f.exists(): Image.open(f).convert('RGB').resize((896, 560), Image.LANCZOS).save(out / f'cover-{lv}.jpg', quality=82, **jpg)
    for who, pic in {**{'p-' + k: v for k, v in PEOPLE[name].items()}, 'me-m': 'me-m', 'me-f': 'me-f'}.items():
        f = src / f'people/{pic}.png'
        if f.exists(): Image.open(f).convert('RGB').resize((224, 224), Image.LANCZOS).save(out / f'{who}.webp', 'WEBP', quality=84, method=6)


def native(p, w):
    """Шрифт родных слов: только латиница, один нужный вес."""
    dst = p / 'assets/fonts/native.woff'
    f = ENGINE / 'fonts' / w['font'][0]
    if w['font'][1]:
        tmp = TMP / 'langlook_native.ttf'
        subprocess.run([sys.executable, '-m', 'fontTools.varLib.instancer', str(f), w['font'][1], '-o', str(tmp), '-q'], check=True); f = tmp
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(f), '--unicodes=U+0020-007E,U+00A0-017F,U+2019,U+2013',
                    '--flavor=woff', '--layout-features=*', f'--output-file={dst}'], check=True)


if __name__ == '__main__':
    src = Path(sys.argv[sys.argv.index('--img') + 1]) if '--img' in sys.argv else None
    for name, w in W.items():
        p = ROOT / f'1{name}-adult'; app = p / 'app'
        if src: images(p, name, w, src)
        for f in ('look.css', 'look.js'): (app / f).write_text((HERE / f).read_text())
        (app / 'theme.css').write_text(theme(name, w)); (app / 'world.js').write_text(world(name, w))
        if w['font']: native(p, w)
        for n, s in (('icon-192', 192), ('icon-512', 512), ('apple-touch-icon', 180)): icon(s, w).save(p / f'assets/{n}.png', optimize=True)
        m = p / 'manifest.json'; j = json.loads(m.read_text()); j['background_color'] = j['theme_color'] = w['light']['bg']
        m.write_text(json.dumps(j, ensure_ascii=False, indent=2) + '\n')
        index(p, name, w); worker(p, name, w)
        print(name, 'ок, картинок', len(list((p / 'img').glob('*'))) if (p / 'img').exists() else 0)
