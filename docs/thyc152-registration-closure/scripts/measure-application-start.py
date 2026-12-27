#!/usr/bin/env python3
"""Measure contrast and touch targets from real application-start screenshots."""
import json, math, re
from collections import Counter
from pathlib import Path
from PIL import Image

ROOT = Path("/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence")

def parse_rgb(value):
    if not value or value in ("transparent", "rgba(0, 0, 0, 0)") or value == "rgba(0, 0, 0, 0)":
        return None
    m = re.findall(r"[\d.]+", value)
    if len(m) < 3: return None
    if value.startswith("rgba") and len(m) >= 4 and float(m[3]) == 0: return None
    return tuple(int(round(float(v))) for v in m[:3])

def hex_rgb(value):
    v = value.lstrip("#")
    return tuple(int(v[i:i+2], 16) for i in (0, 2, 4))

def to_hex(rgb): return "#" + "".join(f"{int(v):02X}" for v in rgb)
def channel(v):
    v = v / 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def luminance(rgb):
    r, g, b = (channel(v) for v in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)
def dist(a, b): return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))

def sample_contrast(img, rect, dpr):
    W, H = img.size
    x0 = max(0, int(math.floor(rect["x"] * dpr))); y0 = max(0, int(math.floor(rect["y"] * dpr)))
    x1 = min(W, int(math.ceil(rect["right"] * dpr))); y1 = min(H, int(math.ceil(rect["bottom"] * dpr)))
    if x1 <= x0 or y1 <= y0: return {"error": "outside screenshot"}
    pixels = list(img.crop((x0, y0, x1, y1)).convert("RGB").getdata())
    counts = Counter(pixels)
    bg = counts.most_common(1)[0][0]
    candidates = []
    for rgb, n in counts.items():
        if n < 5: continue
        ratio = contrast(bg, rgb)
        if ratio >= 1.25: candidates.append((ratio, rgb, n))
    if not candidates: return {"error": "no foreground candidate", "background_hex": to_hex(bg)}
    candidates.sort(key=lambda t: (t[0], t[2]), reverse=True)
    best, fg, n = candidates[0]
    return {"background_hex": to_hex(bg), "foreground_hex": to_hex(fg), "contrast_ratio": round(best, 2), "foreground_pixel_count": n, "crop_px": [x1-x0, y1-y0]}

def measure_fill(img, target, dpr):
    bg = parse_rgb(target.get("backgroundColor"))
    if bg is None: return None
    rect = target["rect"]; W, H = img.size; pad = 10
    x0 = max(0, int(math.floor((rect["x"] - pad) * dpr))); y0 = max(0, int(math.floor((rect["y"] - pad) * dpr)))
    x1 = min(W, int(math.ceil((rect["right"] + pad) * dpr))); y1 = min(H, int(math.ceil((rect["bottom"] + pad) * dpr)))
    if x1 <= x0 or y1 <= y0: return None
    crop = img.crop((x0, y0, x1, y1)).convert("RGB"); px = crop.load()
    row_hits, col_hits = Counter(), Counter()
    for yy in range(crop.height):
        for xx in range(crop.width):
            if dist(px[xx, yy], bg) <= 14:
                row_hits[yy] += 1; col_hits[xx] += 1
    if not row_hits: return None
    mr, mc = max(row_hits.values()), max(col_hits.values())
    vr = [y for y, n in row_hits.items() if n >= max(6, mr * 0.22)]
    vc = [x for x, n in col_hits.items() if n >= max(6, mc * 0.22)]
    if not vr or not vc: return None
    ph = max(vr) - min(vr) + 1; pw = max(vc) - min(vc) + 1
    def pxv(v):
        try: return float(re.sub("px", "", str(v)))
        except ValueError: return 0.0
    bt, bb = pxv(target.get("borderTopWidth")), pxv(target.get("borderBottomWidth"))
    bl, br = pxv(target.get("borderLeftWidth")), pxv(target.get("borderRightWidth"))
    return {"method": "solid-fill pixel bbox + authored border", "width_css": round((pw + (bl+br)*dpr)/dpr, 2), "height_css": round((ph + (bt+bb)*dpr)/dpr, 2)}

out = {"method": {"screenshots": "Real production builds in headless Chromium (Playwright 1.65.1), viewport 390x844 and 1440x900, DPR 2, th-TH, reduced-motion reduce. Full-page PNG for full-card states; viewport PNG for editor/error/draft states.", "contrast": "Measured from actual PNG pixels inside each rendered element rect: background = most frequent colour; foreground = highest-contrast repeated opaque colour (>=5 pixels, contrast >=1.25); WCAG 2.x relative luminance.", "scope": "THYC-152 application-start full state and /status noApplication delta; synthetic local stub only."}, "captures": {}}
data = json.loads((ROOT / "application-start-metrics.json").read_text())
summary_rows = []
for c in data["captures"]:
    key = f"{c['phase']}-{c['scenario']}-{c['viewport']['w']}"
    img = Image.open(ROOT / c["screenshot"]); dpr = c["dpr"]; metrics = c["metrics"]
    contrasts = []
    for t in metrics["textTargets"]:
        if t.get("rect", {}).get("width", 0) <= 0: continue
        res = sample_contrast(img, t["rect"], dpr)
        comp = parse_rgb(t.get("computedColor"))
        item = {"id": t["id"], "label": t["label"], "text": t.get("text", ""), "font_size": t.get("computedFontSize"), "font_weight": t.get("computedFontWeight"), "css_color": to_hex(comp) if comp else None, **res}
        if comp and "foreground_hex" in res:
            actual = hex_rgb(res["foreground_hex"])
            item["pixel_color_within_1_channel_delta_of_css"] = max(abs(a-b) for a,b in zip(comp, actual)) <= 1
        item["pass_aa_4_5"] = res.get("contrast_ratio", 0) >= 4.5
        contrasts.append(item)
    touches = []
    for s in metrics["supports"]:
        r = s["rect"]; item = {"tag": s["tag"], "text": s["text"], "href": s.get("href"), "dom_width_css": r["width"], "dom_height_css": r["height"], "dom_pass_44": r["width"] >= 43.74 and r["height"] >= 43.74}
        if s["tag"] == "button":
            fill = measure_fill(img, s, dpr)
            if fill:
                item["pixel_fill"] = fill; item["pass_44"] = fill["width_css"] >= 43.74 and fill["height_css"] >= 43.74
        item.setdefault("pass_44", item["dom_pass_44"]); touches.append(item)
    out["captures"][key] = {"phase": c["phase"], "sha": c["sha"], "scenario": c["scenario"], "viewport": c["viewport"], "screenshot": c["screenshot"], "syntheticEmail": c["syntheticEmail"], "consoleErrors": c["consoleErrors"], "failedResponses": c["failedResponses"], "textChecks": metrics["text"], "focus": metrics["focus"], "interaction": c.get("interaction"), "screenshot_px": list(img.size), "contrasts": contrasts, "touch_targets": touches, "min_contrast": min([x.get("contrast_ratio", 99) for x in contrasts if "contrast_ratio" in x], default=None), "min_touch_height_css": min([t["dom_height_css"] for t in touches], default=None), "all_contrast_pass_aa": all(x.get("pass_aa_4_5") for x in contrasts if "contrast_ratio" in x), "all_touch_pass_44": all(t["pass_44"] for t in touches), "horizontal_overflow": metrics["document"]["horizontalOverflow"]}
out["summary"] = {
    "captures": len(out["captures"]),
    "after_full_min_contrast": min([v["min_contrast"] for k,v in out["captures"].items() if v["phase"]=="after" and v["textChecks"]["fullCardPresent"]], default=None),
    "after_min_touch_height_css": min([v["min_touch_height_css"] for k,v in out["captures"].items() if v["phase"]=="after"], default=None),
    "all_after_contrast_pass_aa": all(v["all_contrast_pass_aa"] for v in out["captures"].values() if v["phase"]=="after"),
    "all_after_touch_pass_44": all(v["all_touch_pass_44"] for v in out["captures"].values() if v["phase"]=="after"),
    "overflow_views": [k for k,v in out["captures"].items() if v["horizontal_overflow"]],
}
(ROOT / "application-start-measurements.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(out["summary"], ensure_ascii=False, indent=2))
for k,v in out["captures"].items():
    if v["phase"]=="after" and v["scenario"] in ("application-full","status-closed"):
        print(k, "min", v["min_contrast"], "touch", v["min_touch_height_css"])
        for x in v["contrasts"]: print("  ", x["id"], x.get("foreground_hex"), "on", x.get("background_hex"), x.get("contrast_ratio"), x.get("css_color"), x.get("font_size"))
