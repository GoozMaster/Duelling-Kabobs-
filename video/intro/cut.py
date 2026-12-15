"""
Cuts the intro character (video/intro/source/character.png) into animatable layers.

    <python with opencv + scipy> video/intro/cut.py

Writes video/public/intro/:
  body.png    torso + legs, arms removed, torso flanks rebuilt, the neck under the
              beard filled so the head can turn without opening a hole
  head.png    turban, face, ears, beard; brows, eyes and mouth painted out
  nose.png    the nose alone, drawn above the eyes
  coat.png    a tileable coat texture for the drawn sleeves
  rig.json    measured anchor points (source pixels) for the renderer
and proof images in video/out/intro/cut/.

Coordinates are the source image's pixels (1122 x 1402). The outline colour, its
width and every fill are measured from the picture itself.
"""
import json
import os

import cv2
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(HERE, "source", "character.png")
OUT = os.path.join(ROOT, "public", "intro")
PROOF = os.path.join(ROOT, "out", "intro", "cut")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PROOF, exist_ok=True)

rgb = cv2.imread(SRC)[..., ::-1].astype(np.float32)
H, W, _ = rgb.shape
lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
yy, xx = np.mgrid[0:H, 0:W]

BG = np.array([252, 227, 183], np.float32)
INK = np.array([19, 8, 3], np.float32)  # outline core, measured (median of lum<30 is 19,6,1)
STROKE = 9.0  # outline width in source pixels

rng = np.random.default_rng(7)


# ── helpers ──────────────────────────────────────────────────────────────────
def catmull(points, n=24):
    """Smooth polyline through the points (Catmull-Rom), returned as float array."""
    p = np.array(points, np.float32)
    p = np.vstack([p[0], p, p[-1]])
    out = []
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(
                0.5
                * (
                    2 * p1
                    + (-p0 + p2) * t
                    + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                    + (-p0 + 3 * p1 - 3 * p2 + p3) * t3
                )
            )
    out.append(p[-2])
    return np.array(out, np.float32)


SS = 4  # supersampling for anti-aliased masks


def aa_poly(poly):
    """Anti-aliased coverage (0..1) of a filled polygon."""
    m = np.zeros((H * SS, W * SS), np.uint8)
    cv2.fillPoly(m, [np.round(poly * SS).astype(np.int32)], 255, cv2.LINE_8)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def aa_stroke(line, width):
    m = np.zeros((H * SS, W * SS), np.uint8)
    cv2.polylines(m, [np.round(line * SS).astype(np.int32)], False, 255, int(round(width * SS)), cv2.LINE_8)
    # round caps
    for end in (line[0], line[-1]):
        cv2.circle(m, tuple(np.round(end * SS).astype(int)), int(width * SS / 2), 255, -1)
    return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def smooth_fill(src, weight, sigma):
    """Normalised convolution: a smooth colour field from the weighted pixels."""
    w = cv2.GaussianBlur(weight, (0, 0), sigma)
    out = np.stack([cv2.GaussianBlur(src[..., c] * weight, (0, 0), sigma) for c in range(3)], -1)
    return out / np.maximum(w[..., None], 1e-4)


def grain(shape, std):
    """Fine mottling like the picture's paint: blurred noise, one value for all channels."""
    n = rng.normal(0, 1, shape[:2]).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), 1.1)
    n /= n.std() + 1e-6
    return n[..., None] * std


def save_rgba(name, color, alpha):
    a = np.clip(alpha, 0, 1)
    out = np.dstack([np.clip(color, 0, 255), a * 255]).astype(np.uint8)
    cv2.imwrite(os.path.join(OUT, name), cv2.cvtColor(out, cv2.COLOR_RGBA2BGRA))


def proof(name, color, alpha, bg=(120, 200, 140)):
    a = np.clip(alpha, 0, 1)[..., None]
    out = color * a + np.array(bg, np.float32) * (1 - a)
    cv2.imwrite(os.path.join(PROOF, name), np.clip(out, 0, 255).astype(np.uint8)[..., ::-1])


# ── 1. the figure's alpha, with clean anti-aliased edges ─────────────────────
dist_bg = np.sqrt(((rgb - BG) ** 2).sum(-1))
near_bg = (dist_bg < 22).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(near_bg, connectivity=4)
bgmask = np.zeros((H, W), bool)
for i in range(1, n):
    if stats[i, cv2.CC_STAT_AREA] > 400:
        bgmask |= lab == i
fg = ~bgmask
# Edge pixels are a blend of ink and paper: alpha from how far they sit from the paper colour.
edge = fg & ndi.binary_dilation(bgmask, iterations=2)
a_edge = np.clip(dist_bg / np.linalg.norm(INK - BG), 0, 1)
alpha = fg.astype(np.float32)
alpha[edge] = a_edge[edge]
color = rgb.copy()
color[edge] = INK  # un-mix: an edge pixel is ink at partial coverage
# also soften the outside: one ring of partial pixels just outside the mask
ring = ndi.binary_dilation(fg, iterations=1) & ~fg
alpha[ring] = np.clip(a_edge[ring] - 0.12, 0, 1)
color[ring] = INK

# ── 2. the head: turban + face + ears + beard, outline included ─────────────
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
dark = lum < 45
beard_px = (R > 55) & (R < 125) & (R - B > 40) & (G < 80) & (R - G > 25)
skin_px = (R > 200) & (G > 130) & (G < 215) & (B < 170) & (R - B > 60)
light_px = (R > 200) & (G > 190)
turban_px = (abs(R - G) < 22) & (abs(G - B) < 22) & (R > 55) & (R < 130) & ~dark
seed = (beard_px | skin_px | turban_px | light_px) & (yy < 455) & fg
seed &= ~((yy > 350) & turban_px)
seed &= ~((xx < 400) & (yy > 330))
seed = ndi.binary_opening(seed, iterations=1)
lab, n = ndi.label(seed)
sizes = ndi.sum(seed, lab, range(1, n + 1))
head = np.isin(lab, 1 + np.where(sizes > 300)[0])
for _ in range(10):  # grow into the surrounding ink only: the outline belongs to the head
    head = ndi.binary_dilation(head) & (dark | head) & fg
head = ndi.binary_fill_holes(head)
head = ndi.binary_closing(head, iterations=3) & fg
head = ndi.binary_fill_holes(head)
head_soft = cv2.GaussianBlur(head.astype(np.float32), (0, 0), 0.7)
head_alpha = np.minimum(alpha, np.clip(head_soft * 1.4, 0, 1))

# ── 3. the body ──────────────────────────────────────────────────────────────
body_color = color.copy()
body_alpha = alpha * (1 - head.astype(np.float32))

# 3a. torso flanks: where the arms were. Centre lines of the new outline.
FLANK_L = catmull(
    [(452, 356), (428, 365), (406, 380), (392, 404), (388, 436), (392, 485), (398, 545),
     (399, 602), (395, 650), (384, 690), (366, 727)]
)
FLANK_R = catmull(
    [(714, 371), (744, 382), (775, 398), (800, 422), (811, 458), (813, 520), (811, 580),
     (807, 635), (800, 690), (793, 726)]
)
far = 4000.0
# Everything outside each flank line (the old sleeve) is erased; the line itself is redrawn below.
# Each erase region is closed far outside the figure, so its anti-aliased edges never cross the torso.
erase_l = aa_poly(np.vstack([FLANK_L, [[-far, FLANK_L[-1, 1]], [-far, FLANK_L[0, 1]]]]))
erase_r = aa_poly(np.vstack([FLANK_R, [[far, FLANK_R[-1, 1]], [far, FLANK_R[0, 1]]]]))
# above the shoulder curves nothing of the body survives either (the head covers the neck)
body_alpha *= (1 - erase_l) * (1 - erase_r)

# 3b. repaint coat inside the flanks where sleeves, fists and sleeve creases were.
#     The coat is flat colour (std < 1 on a clean patch), so the repaint is a smooth field
#     of the neighbouring coat with only a trace of grain.
patch_l = aa_poly(np.vstack([FLANK_L, [[470, 727], [470, 352]]]))
patch_r = aa_poly(np.vstack([FLANK_R, [[742, 726], [742, 366]]]))
patch = np.clip(patch_l + patch_r, 0, 1)
patch = cv2.GaussianBlur(patch, (0, 0), 3.0) * (patch > 0.02)  # feather inner and bottom edges
patch = np.maximum(patch, (aa_poly(np.vstack([FLANK_L, [[455, 715], [455, 362]]])) +
                           aa_poly(np.vstack([FLANK_R, [[757, 712], [757, 372]]]))).clip(0, 1))
coat_px = (abs(R - G) < 18) & (G - B < 14) & (R > 38) & (R < 80) & ~head & fg
coat_px &= ~ndi.binary_dilation(dark, iterations=3)
coat_w = (coat_px & (patch < 0.01)).astype(np.float32)
coat_field = smooth_fill(rgb, coat_w, 18)
coat_fill = coat_field + grain(rgb.shape, 0.5)
body_color = body_color * (1 - patch[..., None]) + coat_fill * patch[..., None]

# 3c. the new outline along each flank
for line in (FLANK_L, FLANK_R):
    s = aa_stroke(line, STROKE)
    body_color = body_color * (1 - s[..., None]) + INK * s[..., None]
    body_alpha = np.maximum(body_alpha, s * (yy > 360))

# 3d. under the beard: fill a band so a turning head never shows a hole. A smooth field of
#     the collar, shirt and coat next to it (ink and paper excluded, so no dark streaks).
body_px = fg & ~head & ~ndi.binary_dilation(dark, iterations=2) & (yy > 330) & (yy < 520)
under = head & ndi.binary_dilation(~head & fg & (yy > 330), iterations=40) & (yy > 330)
under &= (xx > 440) & (xx < 728)
under_poly = aa_poly(np.array(catmull([(440, 356), (470, 345), (530, 352), (600, 360),
                                        (670, 352), (722, 362), (730, 470), (440, 470)], 8)))
under_f = under & (under_poly > 0.5)
near_w = cv2.GaussianBlur(body_px.astype(np.float32), (0, 0), 7)
neck_field = np.where((near_w > 0.03)[..., None], smooth_fill(body_color, body_px.astype(np.float32), 7),
                      smooth_fill(body_color, body_px.astype(np.float32), 30))
uf = cv2.GaussianBlur(under_f.astype(np.float32), (0, 0), 1.0)
body_color = body_color * (1 - uf[..., None]) + (neck_field + grain(rgb.shape, 0.5)) * uf[..., None]
body_alpha = np.maximum(body_alpha, uf)
# the faint anti-alias ring outside the head's old silhouette is not body
body_alpha *= 1 - (ndi.binary_dilation(head, iterations=3) & ~fg).astype(np.float32)
# nor is the head outline's outer anti-aliased fringe: above the shoulders it goes (only paper
# is behind it); over the collar and coat it becomes the smooth neck field, so a moving head
# leaves no ghost of its old outline
ring = ndi.binary_dilation(head, iterations=4) & ~head & fg
xs_ = np.arange(W, dtype=np.float32)
shoulder_y = np.where(xs_ <= 456, 356 + (452 - xs_) * 0.4, np.where(xs_ >= 712, 371 + 0.37 * (xs_ - 714), 345))
ring_top = ring & (yy < shoulder_y[xx])
ring_low = ring & ~ring_top
body_alpha[ring_top] = 0
body_color[ring_low] = neck_field[ring_low] + grain(rgb.shape, 0.5)[ring_low]
body_alpha[ring_low] = 1

# 3e. under the beard the body is solid (no half-transparent seam where the fill met the
#     original), and in the beard's shadow: darker the deeper under the beard, so a head that
#     lifts or tilts uncovers a soft cast shadow rather than collar details and outline ends
cover = ndi.binary_dilation(head, iterations=2) & (body_alpha > 0.05) & (yy >= shoulder_y[xx] - 2)
body_alpha[cover] = 1
depth = ndi.distance_transform_edt(head)
shade = np.clip((depth - 1.0) / 12.0, 0, 1) * 0.55 * cover
body_color = body_color * (1 - shade[..., None]) + np.array([30, 18, 10], np.float32) * shade[..., None]
# loose specks of body that the head cut left floating
lab_b, n_b = ndi.label(body_alpha > 0.03)
if n_b > 1:
    sizes_b = ndi.sum(np.ones_like(lab_b), lab_b, index=np.arange(1, n_b + 1))
    small = np.isin(lab_b, 1 + np.where(sizes_b < 400)[0])
    body_alpha[ndi.binary_dilation(small, iterations=2)] = 0

save_rgba("body.png", body_color, body_alpha)
proof("body.png", body_color, body_alpha)
# the torso's interior (silhouette pulled in past its outline): where a sleeve's own outline
# is hidden at the shoulder, so the sleeve grows out of the coat without a seam
interior = ndi.binary_erosion(body_alpha > 0.5, iterations=5)
interior = ndi.gaussian_filter(interior.astype(np.float32), 1.2)
save_rgba("body_interior.png", np.zeros_like(body_color), interior)

# ── 4. the head layer, with brows, eyes and mouth painted out ───────────────
head_color = color.copy()


def paint_out(mask, fill_from, radius=6):
    """Inpaint the masked pixels from their surroundings (head pixels only)."""
    global head_color
    src = np.clip(head_color, 0, 255).astype(np.uint8)
    blocked = (mask | ~head).astype(np.uint8) * 255
    out = cv2.inpaint(src, blocked, radius, cv2.INPAINT_TELEA).astype(np.float32)
    m = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 0.8)
    head_color = head_color * (1 - m[..., None]) + out * m[..., None]


def region(poly):
    return aa_poly(np.array(poly, np.float32)) > 0.5


# The nose: the skin blob its outline encloses, grown into that outline.
ink = lum < 110
skin_or_light = ~ink & head
# the nose's left side is open to the face; a short barrier from the eye arc's end to the
# nostril curl closes it for the flood
skin_or_light &= aa_stroke(np.array([(612, 197), (603, 210), (597, 226), (593, 244)], np.float32), 4) < 0.3
nose_lab, _ = ndi.label(skin_or_light)
nose_core = nose_lab == nose_lab[235, 625]
assert nose_core.sum() < 9000, f"nose flood leaked {nose_core.sum()}"
nose = nose_core.copy()
for _ in range(11):
    nose = ndi.binary_dilation(nose) & (ink | nose)
nose = ndi.binary_fill_holes(nose)
# not the tip of the right eye's arc, which touches the nose's top-left corner
nose &= ~region([(590, 185), (617, 185), (614, 199), (604, 205), (590, 205)])

# Brows and closed eyes: dark components lying (almost) wholly inside hand-measured boxes,
# once the nose and its outline are taken away (the eye arcs touch the nose outline).
boxes = [region(p) for p in (
    [(498, 136), (590, 128), (594, 182), (502, 200)],   # left brow
    [(586, 128), (652, 128), (652, 172), (588, 174)],   # right brow
    [(518, 186), (600, 186), (600, 246), (518, 246)],   # left eye + lower lid
    [(598, 174), (654, 174), (654, 208), (598, 208)],   # right eye
)]
cand = (lum < 110) & ~nose & head
lab, n = ndi.label(cand)
marks = np.zeros((H, W), bool)
for box in boxes:
    for i in np.unique(lab[box & cand]):
        if i == 0:
            continue
        comp = lab == i
        if (comp & box).sum() >= 0.85 * comp.sum():
            marks |= comp
# the tip of the right eye's arc where it meets the nose corner
marks |= (lum < 170) & region([(588, 186), (617, 186), (614, 199), (606, 206), (588, 206)]) & ~nose
# the turban proper (big grey regions), not grey anti-alias specks on the skin
_tl, _tn = ndi.label(turban_px & head)
_ts = ndi.sum(turban_px & head, _tl, range(1, _tn + 1))
turban_big = np.isin(_tl, 1 + np.where(_ts > 2000)[0])
protect = nose | turban_big | ~head
# grow over the anti-aliased fringe (into skin only, never into the nose or the turban)
fringe = marks.copy()
for _ in range(4):
    fringe = ndi.binary_dilation(fringe) & ~protect & (lum < 245)
marks = fringe & ~protect
# The face is flat colour: refill from a smooth field of the clean skin around the marks.
skin_ref = skin_px & head & ~ndi.binary_dilation(marks | ink, iterations=3)
near = cv2.GaussianBlur(skin_ref.astype(np.float32), (0, 0), 5)
skin_field = np.where((near > 0.05)[..., None], smooth_fill(rgb, skin_ref.astype(np.float32), 5),
                      smooth_fill(rgb, skin_ref.astype(np.float32), 20))
mk = cv2.GaussianBlur(marks.astype(np.float32), (0, 0), 0.7) * ndi.binary_dilation(marks, iterations=1)
head_color = head_color * (1 - mk[..., None]) + skin_field * mk[..., None]
# stray specks of the old marks' compression noise around them: back to the skin field
zone = ndi.binary_dilation(np.any(boxes, axis=0), iterations=4) & head & ~protect
hc_l = head_color @ np.array([0.3, 0.59, 0.11], np.float32)
sf_l = skin_field @ np.array([0.3, 0.59, 0.11], np.float32)
# a speck is off-colour and not part of a line that is still drawn (judged on the result)
specks = np.zeros((H, W), bool)
for _ in range(3):
    still_ink = ndi.binary_dilation(hc_l < 110, iterations=3)
    off = zone & (np.abs(hc_l - sf_l) > 6) & ~still_ink
    off = ndi.binary_dilation(off, iterations=1) & zone & ~still_ink
    head_color[off] = skin_field[off]
    specks |= off
    hc_l = head_color @ np.array([0.3, 0.59, 0.11], np.float32)
skin_fix = marks | specks
nose_m = cv2.GaussianBlur(nose.astype(np.float32), (0, 0), 0.6)
# skin is near-flat; add the faintest grain so the repaint is not flatter than its surroundings
head_color[skin_fix] += grain(rgb.shape, 0.4)[skin_fix]

# mouth: the whole opening, its rim, teeth and tongue -> beard
mouth = region(catmull([(538, 268), (575, 262), (620, 262), (664, 266), (672, 285), (660, 320),
                        (636, 346), (598, 354), (566, 342), (544, 312), (536, 284), (538, 268)], 10))
beard_ref = beard_px & head & ~mouth & (yy > 250) & (yy < 420)
beard_field = smooth_fill(rgb, (beard_ref & ~ndi.binary_dilation(dark, iterations=2)).astype(np.float32), 14)
mf = cv2.GaussianBlur(mouth.astype(np.float32), (0, 0), 2.0) * ndi.binary_dilation(mouth, iterations=3)
head_color = head_color * (1 - mf[..., None]) + (beard_field + grain(rgb.shape, 1.0)) * mf[..., None]

save_rgba("head.png", head_color, head_alpha)
proof("head.png", head_color, head_alpha)

# the nose as its own layer (outline included), so open eyes can sit behind it
nose_alpha = np.minimum(head_alpha, nose_m)
save_rgba("nose.png", head_color, nose_alpha)
proof("nose.png", head_color, nose_alpha)

# ── 5. a tileable coat texture for the drawn sleeves ─────────────────────────
T = 256
tex = rng.normal(0, 1, (T, T)).astype(np.float32)
tex = ndi.gaussian_filter(tex, 1.1, mode="wrap")
tex = tex / tex.std() * 0.5
coat_base = np.median(rgb[coat_px], axis=0)
tile = np.clip(coat_base[None, None, :] + tex[..., None], 0, 255).astype(np.uint8)
cv2.imwrite(os.path.join(OUT, "coat.png"), tile[..., ::-1])

# ── 6. anchors for the renderer ──────────────────────────────────────────────
skin_base = np.median(rgb[skin_px & head], axis=0)
rig = {
    "size": [W, H],
    "ink": INK.tolist(),
    "stroke": STROKE,
    "colors": {
        "coat": coat_base.round().tolist(),
        "coatShade": (coat_base * 0.78).round().tolist(),
        "skin": skin_base.round().tolist(),
        "beard": np.median(rgb[beard_px & head], axis=0).round().tolist(),
        "paper": BG.tolist(),
    },
    "flankL": FLANK_L[::6].round(1).tolist(),
    "flankR": FLANK_R[::6].round(1).tolist(),
}
with open(os.path.join(OUT, "rig.json"), "w") as f:
    json.dump(rig, f, indent=1)
print("ok", rig["colors"])
