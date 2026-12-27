#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json, math, re
from collections import Counter
from pathlib import Path
from PIL import Image

ROOT = Path('/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence')

def rgb(v):
    if not v or 'rgba(0, 0, 0, 0)' in v or v == 'transparent':
        return None
    m = re.findall(r'[\d.]+', v)
    if len(m) < 3:
        return None
    if v.startswith('rgba') and len(m) >= 4 and float(m[3]) == 0:
        return None
    return tuple(int(round(float(x))) for x in m[:3])

def hx(c):
    return '#' + ''.join(f'{int(x):02X}' for x in c)

def ch(v):
    v = v / 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

def lum(c):
    r, g, b = (ch(x) for x in c)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def con(a, b):
    x, y = lum(a), lum(b)
    hi, lo = max(x, y), min(x, y)
    return (hi + 0.05) / (lo + 0.05)

def sample(img, rect, dpr):
    W, H = img.size
    x0 = max(0, int(math.floor(rect['x'] * dpr)))
    y0 = max(0, int(math.floor(rect['y'] * dpr)))
    x1 = min(W, int(math.ceil(rect['right'] * dpr)))
    y1 = min(H, int(math.ceil(rect['bottom'] * dpr)))
    if x1 <= x0 or y1 <= y0:
        return {'error': 'outside screenshot'}
    px = list(img.crop((x0, y0, x1, y1)).convert('RGB').getdata())
    cnt = Counter(px)
    bg = cnt.most_common(1)[0][0]
    cand = []
    for c, n in cnt.items():
        if n < 5:
            continue
        r = con(bg, c)
        if r >= 1.25:
            cand.append((r, c, n))
    if not cand:
        return {'error': 'no foreground candidate', 'background_hex': hx(bg)}
    cand.sort(key=lambda t: (t[0], t[2]), reverse=True)
    best, fg, n = cand[0]
    return {'background_hex': hx(bg), 'foreground_hex': hx(fg), 'contrast_ratio': round(best, 2), 'foreground_pixel_count': n}

data = json.loads((ROOT / 'application-start-closure-metrics.json').read_text(encoding='utf-8'))
out = {
    'method': 'Real production After build 474d0261 at 1440x900 and 390x844, DPR2, synthetic logged-in user synthetic.applicant152@example.test, local stubs only. Timeout elapsed from page-side performance.now around the availability fetch and DOM MutationObserver; contrast from PNG pixels; touch from rendered DOM rect.',
    'captures': {},
    'summary': {},
}
summary = {
    'captures': len(data['captures']),
    'statusHangTimeout': {},
    'field500Preserve': {},
    'allTimeoutPass': True,
    'allField500Pass': True,
    'overflowViews': [],
    'jsPageErrorsTotal': sum(len(c.get('pageErrors', [])) for c in data['captures']),
}
for c in data['captures']:
    w = c['viewport']['w']
    if c['scenario'] == 'status-hang-timeout':
        key = f'status-hang-timeout-{w}'
        img = Image.open(ROOT / c['finalScreenshot'])
        contrasts = []
        for t in c['final']['textTargets']:
            if not t.get('rect') or t['rect'].get('width', 0) <= 0:
                continue
            r = sample(img, t['rect'], c['dpr'])
            comp = rgb(t.get('computedColor'))
            contrasts.append({
                'id': t['id'], 'label': t['label'], 'text': t.get('text', ''),
                'css_color': hx(comp) if comp else None, **r,
                'pass_aa_4_5': r.get('contrast_ratio', 0) >= 4.5,
            })
        touches = []
        for s in c['final']['supports']:
            rect = s['rect']
            touches.append({
                'tag': s['tag'], 'text': s['text'], 'href': s.get('href'),
                'dom_width_css': rect['width'], 'dom_height_css': rect['height'],
                'dom_pass_44': rect['width'] >= 43.74 and rect['height'] >= 43.74,
            })
        e = c['elapsed']
        final_text = c['final']['text']
        during_text = c['duringHang']['text']
        checks = {
            'loadingVisibleDuringHangSample': during_text['loadingVisible'] is True,
            'noEmptyOrFullDuringHangSample': (not during_text['emptyCardPresent']) and (not during_text['fullCardPresent']) and (not during_text['fullCopyPresent']),
            'abortBetween4800And5600ms': e['abortElapsedMs'] is not None and 4800 <= e['abortElapsedMs'] <= 5600,
            'emptyCardAppearedBetween4800And6000ms': e['emptyAppearedElapsedMs'] is not None and 4800 <= e['emptyAppearedElapsedMs'] <= 6000,
            'emptyCardAfterAbort': final_text['emptyCardPresent'] and not final_text['loadingVisible'],
            'backAndFaqLinksVisible': final_text['backLinkVisible'] and final_text['faqLinkVisible'],
            'headerSignOutVisible': final_text['signOutVisibleCount'] >= 1,
            'noFullCardOrFullCopy': (not final_text['fullCardPresent']) and (not final_text['fullCopyPresent']),
            'noCapacityNumber700': not final_text['capacityNumberPresent'],
            'noHorizontalOverflow': not c['final']['document']['horizontalOverflow'],
            'noJsPageErrors': len(c['pageErrors']) == 0,
        }
        passed = all(checks.values())
        summary['allTimeoutPass'] = summary['allTimeoutPass'] and passed
        if checks['noHorizontalOverflow'] is False:
            summary['overflowViews'].append(key)
        summary['statusHangTimeout'][str(w)] = {
            'passed': passed,
            'abortElapsedMs': e['abortElapsedMs'],
            'rejectElapsedMs': e['rejectElapsedMs'],
            'emptyCardAppearedElapsedMs': e['emptyAppearedElapsedMs'],
            'emptyAfterAbortMs': e['emptyAfterAbortMs'],
            'duringHangSampleElapsedMs': e['duringHangElapsedMs'],
            'availabilityRequests': c['availabilityRequests'],
            'failedAvailabilityRequest': [r for r in c['requests'] if r.startswith('FAILED GET /v1/registration/availability')],
            'checks': checks,
            'minContrast': min([x.get('contrast_ratio', 99) for x in contrasts if 'contrast_ratio' in x], default=None),
            'allContrastPassAA': all(x['pass_aa_4_5'] for x in contrasts),
            'minTouchHeightCss': min([t['dom_height_css'] for t in touches], default=None),
            'allTouchPass44': all(t['dom_pass_44'] for t in touches),
            'finalScreenshot': c['finalScreenshot'],
            'loadingScreenshot': c['screenshots']['loading'],
        }
        out['captures'][key] = {
            'sha': c['sha'], 'viewport': c['viewport'], 'scenario': c['scenario'],
            'screenshots': c['screenshots'], 'elapsed': e, 'trace': c['trace'],
            'requests': c['requests'], 'failedResponses': c['failedResponses'],
            'consoleErrors': c['consoleErrors'], 'pageErrors': c['pageErrors'],
            'availabilityRequests': c['availabilityRequests'],
            'duringHangText': during_text, 'finalText': final_text,
            'contrasts': contrasts, 'touchTargets': touches,
            'minContrast': summary['statusHangTimeout'][str(w)]['minContrast'],
            'allContrastPassAA': summary['statusHangTimeout'][str(w)]['allContrastPassAA'],
            'allTouchPass44': summary['statusHangTimeout'][str(w)]['allTouchPass44'],
            'horizontalOverflow': c['final']['document']['horizontalOverflow'],
        }
    elif c['scenario'] == 'form-500-preserve-fields':
        key = f'form-500-preserve-fields-{w}'
        after_text = c['after']['text']
        before_fields = c['before']['fields']
        after_fields = c['after']['fields']
        field_ids = list(before_fields.keys())
        comparison = {fid: {'before': before_fields[fid], 'after': after_fields[fid], 'equal': before_fields[fid] == after_fields[fid]} for fid in field_ids}
        expected_filled = {
            'firstName': 'สมชาย', 'lastName': 'ทดสอบระบบ', 'nickname': 'ชาย',
            'birthDate': '1990-01-01', 'maritalStatus': 'single', 'gender': 'male',
            'phone': '0812345678', 'lineId': 'synthetic152', 'workDeptId': 'นักศึกษา',
            'foodAllergies': 'แพ้ถั่วและนม', 'addressLine': '123/45 ถนนทดสอบ แขวงทดลอง เขตทดลอง',
        }
        payload_profile = (c['submittedProfilePayloads'][0] or {}).get('profile', {}) if c['submittedProfilePayloads'] else {}
        checks = {
            'all11FieldsEqualBeforeAfter': all(v['equal'] for v in comparison.values()),
            'filledValuesMatchExpected': all(before_fields.get(k) == v for k, v in expected_filled.items()),
            'submittedPayloadHasFilledValues': payload_profile.get('firstName') == expected_filled['firstName'] and payload_profile.get('lastName') == expected_filled['lastName'] and payload_profile.get('nickname') == expected_filled['nickname'] and payload_profile.get('phone') == expected_filled['phone'] and payload_profile.get('lineId') == expected_filled['lineId'] and str(payload_profile.get('workDeptId')) == '7' and payload_profile.get('foodAllergies') == expected_filled['foodAllergies'] and payload_profile.get('addressLine') == expected_filled['addressLine'],
            'roleChoiceMemberPreservedAsSaved': c['rolePreserved'] is True,
            'rolePostOnceThenProfilePostOnce': c['rolePosts'] == 1 and c['profilePosts'] == 1,
            'profile500Observed': '500 POST /v1/registration/profile' in c['failedResponses'],
            'genericAlertExact': after_text['errorAlertText'] == 'บันทึกไม่สำเร็จ ข้อมูลที่กรอกยังอยู่ กรุณาลองใหม่',
            'editorStillPresent': after_text['editorHeadingPresent'] is True,
            'noFullCardOrFullCopy': (not after_text['fullCardPresent']) and (not after_text['fullCopyPresent']),
            'noCapacityNumber700': not after_text['capacityNumberPresent'],
            'availabilityRequestsZero': c['availabilityRequests'] == 0,
            'noHorizontalOverflow': (not c['before']['document']['horizontalOverflow']) and (not c['after']['document']['horizontalOverflow']),
            'noJsPageErrors': len(c['pageErrors']) == 0,
        }
        passed = all(checks.values())
        summary['allField500Pass'] = summary['allField500Pass'] and passed
        if checks['noHorizontalOverflow'] is False:
            summary['overflowViews'].append(key)
        summary['field500Preserve'][str(w)] = {
            'passed': passed,
            'fieldsCompared': len(field_ids),
            'allFieldsEqual': all(v['equal'] for v in comparison.values()),
            'rolePreserved': c['rolePreserved'],
            'genericAlertText': after_text['errorAlertText'],
            'roleBefore': c['before']['role'],
            'roleAfter': c['after']['role'],
            'checks': checks,
            'screenshots': c['screenshots'],
        }
        out['captures'][key] = {
            'sha': c['sha'], 'viewport': c['viewport'], 'scenario': c['scenario'], 'screenshots': c['screenshots'],
            'requests': c['requests'], 'failedResponses': c['failedResponses'],
            'consoleErrors': c['consoleErrors'], 'pageErrors': c['pageErrors'],
            'availabilityRequests': c['availabilityRequests'], 'rolePosts': c['rolePosts'], 'profilePosts': c['profilePosts'],
            'submittedProfilePayload': payload_profile, 'submittedRolePayload': c['submittedRolePayloads'][0] if c['submittedRolePayloads'] else None,
            'comparison': comparison, 'allFieldsEqual': all(v['equal'] for v in comparison.values()),
            'rolePreserved': c['rolePreserved'], 'roleBefore': c['before']['role'], 'roleAfter': c['after']['role'],
            'beforeText': c['before']['text'], 'afterText': after_text,
            'beforeHorizontalOverflow': c['before']['document']['horizontalOverflow'],
            'afterHorizontalOverflow': c['after']['document']['horizontalOverflow'],
            'checks': checks,
        }

out['summary'].update(summary)
(ROOT / 'application-start-closure-measurements.json').write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(out['summary'], ensure_ascii=False, indent=2))
