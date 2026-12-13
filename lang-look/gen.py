#!/usr/bin/env python3
"""gen.py jobs.tsv — локальный FLUX.2 klein 4B, модель грузится один раз.
Строка: out<TAB>WxH<TAB>seed<TAB>ref|-<TAB>prompt. Готовые файлы пропускает."""
import sys, os, time
from pathlib import Path
from mflux.models.common.config import ModelConfig
from mflux.models.flux2.variants import Flux2Klein, Flux2KleinEdit
import gc, mlx.core as mx
kw = dict(model_config=ModelConfig.from_name(model_name='flux2-klein-4b'), model_path=os.path.expanduser('~/ai-local/models/flux2-klein-4b-q8'))
cur = m = None
def model(edit):
    global cur, m
    if cur is not edit:
        m = None; gc.collect(); mx.clear_cache()
        m = (Flux2KleinEdit if edit else Flux2Klein)(**kw); cur = edit
    return m
for l in open(sys.argv[1]):
    if not l.strip() or l[0] == '#': continue
    out, wh, seed, ref, prompt = l.rstrip('\n').split('\t')
    if os.path.exists(out): continue
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    w, h = map(int, wh.split('x')); t = time.time()
    edit = ref != '-'
    extra = dict(image_paths=[Path(r) for r in ref.split(',')]) if edit else {}
    im = model(edit).generate_image(seed=int(seed), prompt=prompt, width=w, height=h, num_inference_steps=4, guidance=1.0, **extra)
    im.save(path=out); print(out, round(time.time() - t, 1), 's', flush=True)
