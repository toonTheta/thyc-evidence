import json, math
from PIL import Image

T = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc224-r2'
DPR = 1
raw = json.load(open(f'{T}/app-metrics.json'))

def parse_rgb(css):
    if not css: return None
    if css.startswith('rgb('):
        parts = css[4:-1].split(',')
        return tuple(float(x.strip()) for x in parts[:3])
    if css.startswith('rgba('):
        parts = css[4:-1].split(',')
        a = float(parts[3].strip()) if len(parts) > 3 else 1
        return tuple(float(x.strip()) for x in parts[:3]) if a else None
    return None

def color_diff(a, b):
    return math.sqrt(sum((a[i]-b[i])**2 for i in range(3)))

def ink_bbox(img, region, bg, threshold=95):
    W, H = img.size
    x0, y0, x1, y1 = region
    x0 = max(0, min(W-1, int(math.floor(x0)))); y0 = max(0, min(H-1, int(math.floor(y0))))
    x1 = max(0, min(W, int(math.ceil(x1)))); y1 = max(0, min(H, int(math.ceil(y1))))
    if x1 <= x0 or y1 <= y0 or bg is None: return None
    pix = img.load(); minx = miny = 10**9; maxx = maxy = -1
    for y in range(y0, y1):
        for x in range(x0, x1):
            p = pix[x, y]
            if len(p) == 4 and p[3] == 0: continue
            if color_diff(p[:3], bg) > threshold:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    if maxx < 0: return None
    return {'xMinCss': minx / DPR, 'xMaxCss': (maxx+1) / DPR, 'yMinCss': miny / DPR, 'yMaxCss': (maxy+1) / DPR,
            'centerYCss': ((miny + maxy + 1) / 2) / DPR, 'heightCss': (maxy + 1 - miny) / DPR}

out = []
for run in raw:
    vp = run['viewport']; w = vp['w']; h = vp['h']
    img = Image.open(f"{T}/shots/{run['file']}").convert('RGBA')
    buttons = []
    for b in (run['metrics']['buttons'] if run['metrics'] else []):
        br = b['buttonRect']; label = b['label']; item = {
            'text': b['text'], 'tag': b['tag'], 'className': b['className'],
            'buttonRect': br, 'height': br['height'], 'width': br['width'],
            'backgroundColor': b['backgroundColor'], 'color': b['color'], 'fontSize': b['fontSize'],
            'lineHeight': b['lineHeight'], 'paddingTop': b['paddingTop'], 'paddingBottom': b['paddingBottom'],
            'minHeight': b['minHeight'], 'gap': b['gap'], 'disabled': b['disabled'],
            'ariaBusy': b['ariaBusy'], 'dataLoading': b['dataLoading'],
            'label': label, 'spinner': b['spinner'], 'icon': b['icon'],
            'overflowX': b['scrollWidth'] > b['clientWidth'],
        }
        fully_visible = br['top'] >= 0 and br['bottom'] <= h and br['left'] >= 0 and br['right'] <= w
        if label and label.get('rect') and fully_visible:
            lr = label['rect']; bg = parse_rgb(b['backgroundColor'])
            pad = 2.0; inset = 3.0
            x0 = (max(br['left'] + inset, lr['left'] - pad)) * DPR
            x1 = (min(br['right'] - inset, lr['right'] + pad)) * DPR
            y0 = (max(br['top'] + inset, lr['top'] - pad)) * DPR
            y1 = (min(br['bottom'] - inset, lr['bottom'] + pad)) * DPR
            bbox = ink_bbox(img, (x0, y0, x1, y1), bg)
            item['labelInk'] = bbox
            if bbox:
                bc = (br['top'] + br['bottom']) / 2
                ic = bbox['centerYCss']
                top_gap = bbox['yMinCss'] - br['top']; bottom_gap = br['bottom'] - bbox['yMaxCss']
                item['offsetYCss'] = round(ic - bc, 2)
                item['topGapCss'] = round(top_gap, 2); item['bottomGapCss'] = round(bottom_gap, 2)
                item['gapDiffCss'] = round(abs(top_gap - bottom_gap), 2)
            if b['icon'] and b['icon'].get('rect') and 'pointer' not in (b['icon'].get('className') or ''):
                ir = b['icon']['rect']
                # skip if svg is an icon inside label (e.g. legacy) - for status primary icon prop only
                ix0 = max(br['left'] + 2, ir['left'] - 0.5) * DPR; ix1 = min(br['right'] - 2, ir['right'] + 0.5) * DPR
                iy0 = max(br['top'] + 2, ir['top'] - 0.5) * DPR; iy1 = min(br['bottom'] - 2, ir['bottom'] + 0.5) * DPR
                ib = ink_bbox(img, (ix0, iy0, ix1, iy1), bg, threshold=60)
                if ib: item['iconInk'] = ib; item['iconOffsetYCss'] = round(ib['centerYCss'] - bc, 2)
            if b['spinner'] and b['spinner'].get('rect'):
                sr = b['spinner']['rect']; bc = (br['top'] + br['bottom']) / 2
                item['spinnerCenterOffsetYCss'] = round((sr['top'] + sr['bottom']) / 2 - bc, 2)
        buttons.append(item)
    out.append({'scenario': run['scenario'], 'phase': run['phase'], 'sha': run['sha'], 'viewport': vp, 'file': run['file'], 'consoleErrors': run['consoleErrors'], 'buttons': buttons})

# comparison for matching scenario/viewport/button text
by = {(r['phase'], r['viewport']['w'], r['scenario'], b['text']): b for r in out for b in r['buttons']}
comp = []
for key, a in by.items():
    phase, w, scenario, text = key
    if phase != 'after': continue
    b = by.get(('before', w, scenario, text))
    if not b: continue
    c = {'scenario': scenario, 'viewport': w, 'text': text,
         'before': {k: b.get(k) for k in ['offsetYCss','topGapCss','bottomGapCss','gapDiffCss','height','width','minHeight','fontSize','label']},
         'after': {k: a.get(k) for k in ['offsetYCss','topGapCss','bottomGapCss','gapDiffCss','height','width','minHeight','fontSize','label']},
         'beforeIconOffset': b.get('iconOffsetYCss'), 'afterIconOffset': a.get('iconOffsetYCss'),
         'beforeSpinnerOffset': b.get('spinnerCenterOffsetYCss'), 'afterSpinnerOffset': a.get('spinnerCenterOffsetYCss')}
    c['heightDelta'] = round(a['height'] - b['height'], 3); c['widthDelta'] = round(a['width'] - b['width'], 3)
    if b.get('offsetYCss') is not None and a.get('offsetYCss') is not None: c['offsetDelta'] = round(a['offsetYCss'] - b['offsetYCss'], 2)
    comp.append(c)

json.dump({'measurements': out, 'comparison': comp}, open(f'{T}/app-analysis.json', 'w'), ensure_ascii=False, indent=2)
print('app analyzed', len(out), 'runs; comparisons', len(comp))
for c in comp:
    if c['scenario'] in ('status', 'status-loading') and c['viewport'] == 390:
        print(c['scenario'], c['viewport'], c['text'], 'B', c['before'].get('offsetYCss'), 'A', c['after'].get('offsetYCss'), 'H', c['before']['height'], '->', c['after']['height'], 'W', c['before']['width'], '->', c['after']['width'], 'icon', c['beforeIconOffset'], '->', c['afterIconOffset'], 'spin', c['beforeSpinnerOffset'], '->', c['afterSpinnerOffset'])
