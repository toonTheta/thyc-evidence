#!/usr/bin/env python3
"""Measure contrast from real-app production-build PNGs and touch targets from rendered DOM metrics."""
import json
import math
import re
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path("/Users/siradanaisutin/OpenBot/Shared/THYC-152/web-evidence")


def parse_rgb(value):
    if not value or value in ("transparent", "rgba(0, 0, 0, 0)"):
        return None
    if value.startswith("#"):
        v = value.lstrip("#")
        if len(v) == 3:
            v = "".join(c * 2 for c in v)
        return tuple(int(v[i:i + 2], 16) for i in (0, 2, 4))
    m = re.findall(r"[\d.]+", value)
    if len(m) < 3:
        return None
    if value.startswith("rgba") and len(m) >= 4 and float(m[3]) == 0:
        return None
    return tuple(int(round(float(v))) for v in m[:3])


def rgb_to_hex(rgb):
    return "#" + "".join(f"{int(v):02X}" for v in rgb)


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


def color_dist(a, b):
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


def sample_contrast(img, rect, dpr):
    W, H = img.size
    x0 = max(0, int(math.floor(rect["x"] * dpr)))
    y0 = max(0, int(math.floor(rect["y"] * dpr)))
    x1 = min(W, int(math.ceil(rect["right"] * dpr)))
    y1 = min(H, int(math.ceil(rect["bottom"] * dpr)))
    if x1 <= x0 or y1 <= y0:
        return {"error": "outside screenshot", "rect_px": [x0, y0, x1, y1]}
    crop = img.crop((x0, y0, x1, y1)).convert("RGB")
    pixels = list(crop.getdata())
    counts = Counter(pixels)
    bg = counts.most_common(1)[0][0]
    candidates = []
    for rgb, n in counts.items():
        if n < 5:
            continue
        ratio = contrast(bg, rgb)
        if ratio >= 1.25:
            candidates.append((ratio, rgb, n))
    if not candidates:
        return {"error": "no foreground candidate", "crop_px": [x1 - x0, y1 - y0], "background_hex": rgb_to_hex(bg)}
    candidates.sort(key=lambda t: (t[0], t[2]), reverse=True)
    best_ratio, fg, fg_count = candidates[0]
    return {
        "background_hex": rgb_to_hex(bg),
        "foreground_hex": rgb_to_hex(fg),
        "contrast_ratio": round(best_ratio, 2),
        "foreground_pixel_count": fg_count,
        "crop_px": [x1 - x0, y1 - y0],
    }


def measure_fill(img, target, dpr):
    bg = parse_rgb(target.get("backgroundColor"))
    if bg is None:
        return None
    rect = target["rect"]
    W, H = img.size
    pad = 10
    x0 = max(0, int(math.floor((rect["x"] - pad) * dpr)))
    y0 = max(0, int(math.floor((rect["y"] - pad) * dpr)))
    x1 = min(W, int(math.ceil((rect["right"] + pad) * dpr)))
    y1 = min(H, int(math.ceil((rect["bottom"] + pad) * dpr)))
    if x1 <= x0 or y1 <= y0:
        return None
    crop = img.crop((x0, y0, x1, y1)).convert("RGB")
    px = crop.load()
    xs, ys = [], []
    row_hits, col_hits = Counter(), Counter()
    for yy in range(crop.height):
        for xx in range(crop.width):
            if color_dist(px[xx, yy], bg) <= 14:
                xs.append(xx)
                ys.append(yy)
                row_hits[yy] += 1
                col_hits[xx] += 1
    if not xs:
        return None
    max_row = max(row_hits.values())
    max_col = max(col_hits.values())
    valid_rows = [y for y, n in row_hits.items() if n >= max(6, max_row * 0.22)]
    valid_cols = [x for x, n in col_hits.items() if n >= max(6, max_col * 0.22)]
    if not valid_rows or not valid_cols:
        return None
    pixel_h = max(valid_rows) - min(valid_rows) + 1
    pixel_w = max(valid_cols) - min(valid_cols) + 1
    def px(v):
        try:
            return float(re.sub("px", "", str(v)))
        except ValueError:
            return 0.0
    bt, bb = px(target.get("borderTopWidth")), px(target.get("borderBottomWidth"))
    bl, br = px(target.get("borderLeftWidth")), px(target.get("borderRightWidth"))
    return {
        "method": "solid-fill pixel bbox + authored border",
        "width_css": round((pixel_w + (bl + br) * dpr) / dpr, 2),
        "height_css": round((pixel_h + (bt + bb) * dpr) / dpr, 2),
    }


def measure_capture(capture, shot_root):
    img = Image.open(shot_root / capture["screenshot"])
    dpr = capture["dpr"]
    metrics = capture["metrics"]
    contrasts = []
    for t in metrics.get("textTargets", []):
        if t.get("rect", {}).get("width", 0) <= 0:
            continue
        res = sample_contrast(img, t["rect"], dpr)
        comp_fg = parse_rgb(t.get("computedColor"))
        item = {
            "id": t["id"], "label": t["label"], "text": t.get("text", ""),
            "font_size": t.get("computedFontSize"), "font_weight": t.get("computedFontWeight"),
            "css_color": rgb_to_hex(comp_fg) if comp_fg else None,
            **res,
        }
        if comp_fg and "foreground_hex" in res:
            actual = parse_rgb(res["foreground_hex"])
            item["pixel_color_within_1_channel_delta_of_css"] = max(abs(a - b) for a, b in zip(comp_fg, actual)) <= 1
        item["pass_aa_4_5"] = res.get("contrast_ratio", 0) >= 4.5
        contrasts.append(item)
    touches = []
    for s in metrics.get("supports", []):
        rect = s["rect"]
        item = {
            "tag": s["tag"], "text": s["text"], "href": s.get("href"),
            "dom_width_css": rect["width"], "dom_height_css": rect["height"],
            "computed_background": s.get("backgroundColor"), "computed_color": s.get("color"),
            "dom_pass_44": rect["width"] >= 44 - 0.26 and rect["height"] >= 44 - 0.26,
        }
        if s["tag"] == "button":
            fill = measure_fill(img, s, dpr)
            if fill:
                item["pixel_fill"] = fill
                item["pass_44"] = fill["width_css"] >= 44 - 0.26 and fill["height_css"] >= 44 - 0.26
        if "pass_44" not in item:
            item["pass_44"] = item["dom_pass_44"]
        touches.append(item)
    # In loading state the primary button is disabled with animated spinner; report opacity from supports.
    return {
        "screenshot_px": list(img.size),
        "contrasts": contrasts,
        "touch_targets": touches,
        "min_contrast": min([c.get("contrast_ratio", 99) for c in contrasts if "contrast_ratio" in c], default=None),
        "min_touch_height_css": min([t["dom_height_css"] for t in touches], default=None),
        "all_contrast_pass_aa": all(c.get("pass_aa_4_5") for c in contrasts if "contrast_ratio" in c),
        "all_touch_pass_44": all(t.get("pass_44") for t in touches),
        "horizontal_overflow": metrics["document"]["horizontalOverflow"],
    }


out = {
    "method": {
        "screenshots": "Real production builds in headless Chromium (Playwright 1.65.1), viewport 390x844 and 1440x900 CSS px, DPR 2, th-TH, reduced-motion reduce. Register full-page PNGs; public P2 full-page, P1/P3 viewport PNGs.",
        "contrast": "Measured from actual PNG pixels inside each rendered element rect: background = most frequent colour; foreground = highest-contrast repeated opaque colour (>=5 pixels, contrast >=1.25); ratio uses WCAG 2.x relative luminance.",
        "touch": "Rendered DOM rect width/height in CSS px; filled buttons/inputs also checked with solid-fill pixel bbox + authored border; threshold 44 CSS px.",
        "scope": "THYC-152 Web and public-site implementation evidence; synthetic local API stub and synthetic emails only.",
    },
    "register": {},
    "public": {},
}
reg = json.loads((ROOT / "register-metrics.json").read_text())
for c in reg["captures"]:
    key = f"{c['phase']}-{c['scenario']}-{c['viewport']['w']}"
    m = measure_capture(c, ROOT)
    out["register"][key] = {
        "phase": c["phase"], "sha": c["sha"], "scenario": c["scenario"], "viewport": c["viewport"],
        "screenshot": c["screenshot"], "syntheticEmail": c["syntheticEmail"],
        "requests": c["requests"], "consoleErrors": c["consoleErrors"], "interaction": c["interaction"],
        "textChecks": c["metrics"]["text"], "focus": c["metrics"]["focus"], "email": c["metrics"]["email"],
        "fonts": c["metrics"]["fonts"], **m,
    }
pub = json.loads((ROOT / "public-metrics.json").read_text())
for c in pub["captures"]:
    variant = c.get("variant", "full")
    key = f"{c['phase']}-{c['page']}{'-section' if variant == 'section' else ''}-{c['requestedState']}-{c['viewport']['w']}"
    m = measure_capture(c, ROOT)
    out["public"][key] = {
        "phase": c["phase"], "sha": c["sha"], "page": c["page"], "pageTitle": c["pageTitle"],
        "variant": c.get("variant", "full"), "requestedState": c["requestedState"], "viewport": c["viewport"],
        "screenshot": c["screenshot"], "fullPage": c["fullPage"],
        "requests": c["requests"], "consoleErrors": c["consoleErrors"],
        "htmlState": c["metrics"]["htmlState"], "textChecks": c["metrics"]["text"], "fonts": c["metrics"]["fonts"], **m,
    }

summary = {"register": {}, "public": {}}
for group in ("register", "public"):
    for key, v in out[group].items():
        if key.endswith("-390") or key.endswith("-1440"):
            pass
    all_c = [c for v in out[group].values() for c in v["contrasts"] if "contrast_ratio" in c]
    worst = min(all_c, key=lambda c: c["contrast_ratio"]) if all_c else None
    touch = [t for v in out[group].values() for t in v["touch_targets"]]
    worst_touch = min(touch, key=lambda t: t["dom_height_css"]) if touch else None
    summary[group] = {
        "captures": len(out[group]),
        "min_contrast_ratio": worst["contrast_ratio"] if worst else None,
        "min_contrast_pair": f"{worst['foreground_hex']} on {worst['background_hex']}" if worst else None,
        "min_contrast_where": worst["label"] if worst else None,
        "min_touch_height_css": worst_touch["dom_height_css"] if worst_touch else None,
        "min_touch_text": worst_touch["text"] if worst_touch else None,
        "all_contrast_pass_aa": all(v["all_contrast_pass_aa"] for v in out[group].values()),
        "all_touch_pass_44": all(v["all_touch_pass_44"] for v in out[group].values()),
        "horizontal_overflow_views": [k for k, v in out[group].items() if v["horizontal_overflow"]],
    }
out["summary"] = summary
(ROOT / "measurements.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps(summary, ensure_ascii=False, indent=2))
print("\nRegister after details:")
for key, v in out["register"].items():
    if v["phase"] != "after":
        continue
    print(key, "min", v["min_contrast"], "touch", v["min_touch_height_css"], "aa", v["all_contrast_pass_aa"], "44", v["all_touch_pass_44"])
    for c in v["contrasts"]:
        print("  ", c["id"], c.get("foreground_hex"), "on", c.get("background_hex"), "=", c.get("contrast_ratio"), "css", c.get("css_color"), "size", c["font_size"])
    for t in v["touch_targets"]:
        print("   touch", t["tag"], t["text"][:30], "dom", t["dom_width_css"], t["dom_height_css"], "pixel", t.get("pixel_fill"), "pass", t["pass_44"])
print("\nPublic after details:")
for key, v in out["public"].items():
    if v["phase"] != "after":
        continue
    print(key, "min", v["min_contrast"], "touch", v["min_touch_height_css"], "aa", v["all_contrast_pass_aa"], "44", v["all_touch_pass_44"])
    for c in v["contrasts"]:
        print("  ", c["id"], c.get("foreground_hex"), "on", c.get("background_hex"), "=", c.get("contrast_ratio"), "css", c.get("css_color"), "size", c["font_size"])
    for t in v["touch_targets"]:
        print("   touch", t["tag"], t["text"][:30], "dom", t["dom_width_css"], t["dom_height_css"], "pass", t["pass_44"])
