import json, math, os
from PIL import Image

T = '/private/var/folders/gy/sn4nsqsn45xf96pbzgzjylh80000gn/T/opencode/thyc224-r1'
raw = json.load(open(f'{T}/harness/raw-metrics.json'))
DPR = 3

def parse_rgb(css):
    if css.startswith('rgb('):
        parts = css[4:-1].split(',')
        return tuple(float(x.strip()) for x in parts[:3])
    if css.startswith('rgba('):
        parts = css[4:-1].split(',')
        a = float(parts[3].strip()) if len(parts) > 3 else 1
        if a == 0:
            return None
        return tuple(float(x.strip()) for x in parts[:3])
    return None

def color_diff(a, b):
    return math.sqrt(sum((a[i]-b[i])**2 for i in range(3)))

def ink_bbox(img, region, bg, threshold=95):
    W, H = img.size
    x0, y0, x1, y1 = region
    x0 = max(0, min(W-1, int(math.floor(x0))))
    y0 = max(0, min(H-1, int(math.floor(y0))))
    x1 = max(0, min(W, int(math.ceil(x1))))
    y1 = max(0, min(H, int(math.ceil(y1))))
    if x1 <= x0 or y1 <= y0 or bg is None:
        return None
    pix = img.load()
    minx = miny = 10**9
    maxx = maxy = -1
    for y in range(y0, y1):
        for x in range(x0, x1):
            p = pix[x, y]
            if len(p) == 4 and p[3] == 0:
                continue
            if color_diff(p[:3], bg) > threshold:
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
    if maxx < 0:
        return None
    return {
        'xMinDev': minx, 'xMaxDev': maxx, 'yMinDev': miny, 'yMaxDev': maxy,
        'xMinCss': minx / DPR, 'xMaxCss': (maxx + 1) / DPR,
        'yMinCss': miny / DPR, 'yMaxCss': (maxy + 1) / DPR,
        'centerXCss': ((minx + maxx + 1) / 2) / DPR,
        'centerYCss': ((miny + maxy + 1) / 2) / DPR,
        'widthCss': (maxx + 1 - minx) / DPR,
        'heightCss': (maxy + 1 - miny) / DPR,
    }

out = []
for run in raw:
    phase = run['phase']; vp = run['viewport']; w = vp['w']; h = vp['h']
    group = run['group']
    img = Image.open(f"{T}/shots/{run['screenshot']}").convert('RGBA')
    ox = oy = 0.0
    for m in run['metrics']:
        bg = parse_rgb(m['buttonStyle']['backgroundColor']) if m['buttonStyle'] else None
        br_page = m['buttonRect']
        br = br_page
        res = {
            'phase': phase, 'sha': run['sha'], 'viewport': vp, 'id': m['id'], 'group': group,
            'tag': m['tag'], 'className': m['className'], 'ariaLabel': m['ariaLabel'],
            'buttonRect': {k: round(v, 3) for k, v in br_page.items()} if br_page else None,
            'buttonStyle': m['buttonStyle'],
            'wrapperPresent': m['wrapperPresent'], 'wrapperTextEmpty': m['wrapperTextEmpty'],
            'labelText': m['label']['text'] if m['label'] else None,
            'wrapperClassMatches': m['label']['wrapperClassMatches'] if m['label'] else None,
            'wrapperDisplay': m['label']['wrapperDisplay'] if m['label'] else None,
            'wrapperTransform': m['label']['wrapperTransform'] if m['label'] else None,
            'lineCount': m['label']['lineCount'] if m['label'] else None,
            'icon': m['icon'],
            'screenshot': run['screenshot'],
        }
        if br:
            res['buttonCenterY'] = round((br['top'] + br['bottom']) / 2, 3)
            res['height'] = round(br['height'], 3)
            res['width'] = round(br['width'], 3)
            res['top'] = round(br['top'], 3)
        if m['label'] and m['label']['rect'] and br:
            lr_page = m['label']['rect']
            lr = {k: (v - ox if k in ('left', 'right') else v - oy if k in ('top', 'bottom') else v) for k, v in lr_page.items()}
            # scan text-only region, padded 2 CSS px but clamped inside border box
            pad = 2.0
            inset = 3.0
            x0 = (max(br['left'] + inset, lr['left'] - pad)) * DPR
            x1 = (min(br['right'] - inset, lr['right'] + pad)) * DPR
            y0 = (max(br['top'] + inset, lr['top'] - pad)) * DPR
            y1 = (min(br['bottom'] - inset, lr['bottom'] + pad)) * DPR
            bbox = ink_bbox(img, (x0, y0, x1, y1), bg)
            res['labelRect'] = {k: round(v, 3) for k, v in lr_page.items()}
            res['labelInk'] = bbox
            if bbox and br:
                bc = (br['top'] + br['bottom']) / 2
                ic = bbox['centerYCss']
                top_gap = bbox['yMinCss'] - br['top']
                bottom_gap = br['bottom'] - bbox['yMaxCss']
                res['offsetYCss'] = round(ic - bc, 2)
                res['topGapCss'] = round(top_gap, 2)
                res['bottomGapCss'] = round(bottom_gap, 2)
                res['gapDiffCss'] = round(abs(top_gap - bottom_gap), 2)
                res['offsetPass15'] = abs(res['offsetYCss']) <= 1.5
                res['gapPass30'] = res['gapDiffCss'] <= 3.0
        if m['icon'] and br:
            ir_page = m['icon']['rect']
            ir = {k: (v - ox if k in ('left', 'right') else v - oy if k in ('top', 'bottom') else v) for k, v in ir_page.items()}
            bc = (br['top'] + br['bottom']) / 2
            is_spinner = 'spinner' in (m['icon']['className'] or '')
            if is_spinner:
                ic = (ir['top'] + ir['bottom']) / 2
                res['iconMeasuredBy'] = 'dom-rect'
                res['iconRect'] = {k: round(v, 3) for k, v in ir_page.items()}
                res['iconOffsetYCss'] = round(ic - bc, 2)
                res['iconInk'] = None
            else:
                # scan icon rect padded 0.5 CSS px clamped to button
                x0 = max(br['left'] + 2, ir['left'] - 0.5) * DPR
                x1 = min(br['right'] - 2, ir['right'] + 0.5) * DPR
                y0 = max(br['top'] + 2, ir['top'] - 0.5) * DPR
                y1 = min(br['bottom'] - 2, ir['bottom'] + 0.5) * DPR
                bbox = ink_bbox(img, (x0, y0, x1, y1), bg, threshold=60)
                res['iconMeasuredBy'] = 'pixel-ink'
                res['iconRect'] = {k: round(v, 3) for k, v in ir_page.items()}
                res['iconInk'] = bbox
                if bbox:
                    res['iconOffsetYCss'] = round(bbox['centerYCss'] - bc, 2)
        out.append(res)

# comparison table
by_key = {(r['phase'], r['viewport']['w'], r['id']): r for r in out}
comp = []
for (phase, w, cid), a in by_key.items():
    if phase != 'after': continue
    b = by_key.get(('before', w, cid))
    if not b: continue
    c = {
        'id': cid, 'viewport': w,
        'before': {k: b.get(k) for k in ['offsetYCss','topGapCss','bottomGapCss','gapDiffCss','height','width','wrapperDisplay','wrapperTransform','lineCount']},
        'after': {k: a.get(k) for k in ['offsetYCss','topGapCss','bottomGapCss','gapDiffCss','height','width','wrapperDisplay','wrapperTransform','lineCount']},
        'beforeIconOffset': b.get('iconOffsetYCss'), 'afterIconOffset': a.get('iconOffsetYCss'),
    }
    if b.get('height') is not None and a.get('height') is not None:
        c['heightDelta'] = round(a['height'] - b['height'], 3)
        c['widthDelta'] = round(a['width'] - b['width'], 3)
    if b.get('offsetYCss') is not None and a.get('offsetYCss') is not None:
        c['offsetDelta'] = round(a['offsetYCss'] - b['offsetYCss'], 2)
    if b.get('iconOffsetYCss') is not None and a.get('iconOffsetYCss') is not None:
        c['iconOffsetDelta'] = round(a['iconOffsetYCss'] - b['iconOffsetYCss'], 2)
    comp.append(c)

json.dump({'measurements': out, 'comparison': comp}, open(f'{T}/harness/measure.json', 'w'), ensure_ascii=False, indent=2)
print('analyzed', len(out), 'runs; comparisons', len(comp))
for c in comp:
    if c['viewport'] == 1440 or c['id'] in ('primary-profile','primary-review','secondary-faq','secondary-update','button-loading-label','button-legacy-icon-children','link-trailing-icon-children'):
        print(c['viewport'], c['id'], 'B', c['before']['offsetYCss'], c['before']['topGapCss'], c['before']['bottomGapCss'], 'A', c['after']['offsetYCss'], c['after']['topGapCss'], c['after']['bottomGapCss'], 'H', c['before']['height'], '->', c['after']['height'], 'W', c['before']['width'], '->', c['after']['width'], 'icon', c['beforeIconOffset'], '->', c['afterIconOffset'])
