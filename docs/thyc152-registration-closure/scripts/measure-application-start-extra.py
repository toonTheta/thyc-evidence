#!/usr/bin/env python3
import json, math, re
from collections import Counter
from pathlib import Path
from PIL import Image
ROOT=Path('/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence')
def rgb(v):
    if not v or 'rgba(0, 0, 0, 0)' in v or v=='transparent': return None
    m=re.findall(r'[\d.]+',v)
    if len(m)<3: return None
    if v.startswith('rgba') and len(m)>=4 and float(m[3])==0: return None
    return tuple(int(round(float(x))) for x in m[:3])
def hx(c): return '#'+''.join(f'{int(x):02X}' for x in c)
def ch(v):
    v=v/255.0; return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
def lum(c):
    r,g,b=(ch(x) for x in c); return .2126*r+.7152*g+.0722*b
def con(a,b):
    x,y=lum(a),lum(b); hi,lo=max(x,y),min(x,y); return (hi+.05)/(lo+.05)
def sample(img,rect,dpr):
    W,H=img.size; x0=max(0,int(math.floor(rect['x']*dpr))); y0=max(0,int(math.floor(rect['y']*dpr))); x1=min(W,int(math.ceil(rect['right']*dpr))); y1=min(H,int(math.ceil(rect['bottom']*dpr)))
    if x1<=x0 or y1<=y0: return {'error':'outside screenshot'}
    px=list(img.crop((x0,y0,x1,y1)).convert('RGB').getdata()); cnt=Counter(px); bg=cnt.most_common(1)[0][0]; cand=[]
    for c,n in cnt.items():
        if n<5: continue
        r=con(bg,c)
        if r>=1.25: cand.append((r,c,n))
    if not cand: return {'error':'no foreground candidate','background_hex':hx(bg)}
    cand.sort(key=lambda t:(t[0],t[2]),reverse=True); best,fg,n=cand[0]
    return {'background_hex':hx(bg),'foreground_hex':hx(fg),'contrast_ratio':round(best,2),'foreground_pixel_count':n}
out={'method':'Real production After build 474d0261, 390/844 and 1440/900, DPR2; contrast from PNG pixels; touch from rendered DOM rect. Synthetic stubs only.','captures':{}}
data=json.loads((ROOT/'application-start-extra-metrics.json').read_text(encoding='utf-8'))
for c in data['captures']:
    key=f"{c['scenario']}-{c['viewport']['w']}"; img=Image.open(ROOT/c['screenshot']); dpr=c['dpr']; m=c['metrics']; cs=[]
    for t in m['textTargets']:
        if t.get('rect',{}).get('width',0)<=0: continue
        r=sample(img,t['rect'],dpr); comp=rgb(t.get('computedColor')); item={'id':t['id'],'label':t['label'],'text':t.get('text',''),'css_color':hx(comp) if comp else None,**r,'pass_aa_4_5':r.get('contrast_ratio',0)>=4.5}; cs.append(item)
    touches=[]
    for s in m['supports']:
        r=s['rect']; touches.append({'tag':s['tag'],'text':s['text'],'href':s.get('href'),'dom_width_css':r['width'],'dom_height_css':r['height'],'dom_pass_44':r['width']>=43.74 and r['height']>=43.74})
    out['captures'][key]={'sha':c['sha'],'scenario':c['scenario'],'viewport':c['viewport'],'screenshot':c['screenshot'],'availabilityRequests':c['availabilityRequests'],'requests':c['requests'],'failedResponses':c['failedResponses'],'consoleErrors':c['consoleErrors'],'textChecks':m['text'],'screenshot_px':list(img.size),'contrasts':cs,'touch_targets':touches,'min_contrast':min([x.get('contrast_ratio',99) for x in cs if 'contrast_ratio' in x],default=None),'min_touch_height_css':min([t['dom_height_css'] for t in touches],default=None),'all_contrast_pass_aa':all(x.get('pass_aa_4_5') for x in cs if 'contrast_ratio' in x),'all_touch_pass_44':all(t['dom_pass_44'] for t in touches),'horizontal_overflow':m['document']['horizontalOverflow']}
out['summary']={'captures':len(out['captures']),'all_contrast_pass_aa':all(v['all_contrast_pass_aa'] for v in out['captures'].values() if v['contrasts']),'all_touch_pass_44':all(v['all_touch_pass_44'] for v in out['captures'].values()),'overflow_views':[k for k,v in out['captures'].items() if v['horizontal_overflow']],'status_existing_availability_requests':[v['availabilityRequests'] for k,v in out['captures'].items() if k.startswith('status-existing')],'guard_states_no_full':all(not v['textChecks']['fullCardPresent'] and v['textChecks']['editorHeadingPresent'] for k,v in out['captures'].items() if k.startswith('guard-')),'unavailable_states_no_full_keep_empty':all(not v['textChecks']['fullCardPresent'] and v['textChecks']['emptyCardPresent'] and v['textChecks']['backLinkVisible'] and v['textChecks']['faqLinkVisible'] and v['textChecks']['signOutVisibleCount']>=1 for k,v in out['captures'].items() if k.startswith('status-unavailable'))}
(ROOT/'application-start-extra-measurements.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(out['summary'],ensure_ascii=False,indent=2))
# request audit including editor states from main metrics
main=json.loads((ROOT/'application-start-metrics.json').read_text(encoding='utf-8'))
audit={'method':'availability request counts recorded by Playwright request log during real production build captures; synthetic stubs only.','captures':{f"{c['phase']}-{c['scenario']}-{c['viewport']['w']}":{'availabilityRequests':sum(1 for r in c['requests'] if r.endswith('/v1/registration/availability')),'requests':c['requests']} for c in main['captures']}}
(ROOT/'application-start-request-audit.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('editor availabilityRequests:', {k:v['availabilityRequests'] for k,v in audit['captures'].items() if 'editor' in k})
