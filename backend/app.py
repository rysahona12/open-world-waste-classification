"""
Open-World Waste Classification — inference API.

Serves the checkpoint exported by NB7 and returns, for every uploaded image,
the prediction plus four explanations:

  1. prototype similarities  — this IS the decision function, not a proxy
  2. Grad-CAM heatmap        — where the backbone looked
  3. nearest training images — what it is reminded of
  4. rejection gauge         — score against the calibrated threshold

Unknown images additionally get an open-vocabulary name from BLIP, which is
the part no closed-set demo can do.

Deploy to HuggingFace Spaces (free CPU tier is enough).
"""

from __future__ import annotations

import base64
import io
import json
import os
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image

HERE = Path(__file__).parent.resolve()
BUNDLE_DIR = Path(os.environ.get("BUNDLE_DIR", HERE / "owwaste_deploy"))

# Keep every downloaded weight inside this folder so the whole thing can be
# zipped and run on another machine with no internet.
os.environ.setdefault("HF_HOME", str(HERE / "models"))
os.environ.setdefault("TORCH_HOME", str(HERE / "models"))
os.environ.setdefault("MPLCONFIGDIR", str(HERE / "models" / "mpl"))
(HERE / "models").mkdir(exist_ok=True)

# CPU only. GPUs vary between laptops and CUDA builds are 2.5 GB; CPU inference
# is ~1.5 s for a known image and ~5 s for an unknown, which is fine for a demo.
DEVICE = torch.device("cpu")
torch.set_num_threads(max(1, (os.cpu_count() or 4) // 2))

app = FastAPI(title="Open-World Waste Classification API", version="1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # tighten to your Vercel domain for production
    allow_methods=["*"],
    allow_headers=["*"],
)

STATE: dict = {"ready": False}


# ══════════════════════════════════════════════════════════════════════════
#  model definition — must match owwaste.core.ProjectionHead exactly
# ══════════════════════════════════════════════════════════════════════════

class ProjectionHead(nn.Module):
    def __init__(self, in_dim, out_dim, hidden=512, p_drop=0.1):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_dim, hidden), nn.BatchNorm1d(hidden), nn.ReLU(inplace=True),
            nn.Dropout(p_drop), nn.Linear(hidden, out_dim))

    def forward(self, x):
        return self.net(x)


def load_everything():
    import open_clip

    bundle = torch.load(BUNDLE_DIR / "model.pt", map_location="cpu", weights_only=False)

    clip_model, _, preprocess = open_clip.create_model_and_transforms(
        bundle["clip_model"], pretrained=bundle["clip_pretrained"])
    clip_model = clip_model.to(DEVICE).eval()
    for p in clip_model.parameters():
        p.requires_grad_(False)

    with torch.no_grad():
        clip_dim = clip_model.encode_image(
            torch.zeros(1, 3, 224, 224, device=DEVICE)).shape[1]

    proj = ProjectionHead(clip_dim, bundle["embedding_dim"]).to(DEVICE)
    proj.load_state_dict(bundle["proj_head"])
    proj.eval()

    head = nn.Linear(bundle["embedding_dim"], bundle["n_classes"]).to(DEVICE)
    head.load_state_dict(bundle["class_head"])
    head.eval()

    ex_path = BUNDLE_DIR / "exemplars.pt"
    exemplars = torch.load(ex_path, map_location="cpu", weights_only=False) \
        if ex_path.exists() else None

    STATE.update(
        bundle=bundle, clip=clip_model, preprocess=preprocess,
        proj=proj, head=head,
        protos=bundle["prototypes"].to(DEVICE),
        threshold=float(bundle["threshold"]),
        detector=bundle["detector"],
        idx_to_name={int(k): v for k, v in bundle["idx_to_name"].items()},
        idx_to_stream={int(k): v for k, v in bundle["idx_to_stream"].items()},
        idx_to_bio={int(k): v for k, v in bundle["idx_to_biodegradable"].items()},
        exemplars=exemplars, clip_dim=clip_dim, ready=True,
    )
    print(f"loaded {bundle['n_classes']} classes | detector {bundle['detector']} "
          f"| threshold {bundle['threshold']:.4f} | device {DEVICE}")


@app.on_event("startup")
def _startup():
    load_everything()


# ══════════════════════════════════════════════════════════════════════════
#  scoring
# ══════════════════════════════════════════════════════════════════════════

def unknown_score(z: torch.Tensor) -> torch.Tensor:
    """Higher == more likely unknown. Must match the detector the threshold
    was calibrated with, or the decision is meaningless."""
    det = STATE["detector"]
    if det in ("Prototype", "Mahalanobis"):
        return -(F.normalize(z, dim=1) @ STATE["protos"].t()).max(1).values
    logits = STATE["head"](z)
    if det in ("CE+Energy", "VOS"):
        return -torch.logsumexp(logits, dim=1)
    if det == "MaxLogit":
        return -logits.max(1).values
    return -logits.softmax(1).max(1).values


# ══════════════════════════════════════════════════════════════════════════
#  XAI 2 — Grad-CAM over the CLIP visual transformer
# ══════════════════════════════════════════════════════════════════════════

def grad_cam(pixel: torch.Tensor, target_idx: int, orig: Image.Image) -> str | None:
    """Attention-weighted activation map from the last transformer block.

    The backbone is frozen but gradients still flow through it, so this is a
    genuine saliency map rather than a decorative overlay.
    """
    try:
        clip_model = STATE["clip"]
        block = clip_model.visual.transformer.resblocks[-1]
        acts, grads = {}, {}

        def fwd(_m, _i, o):
            acts["v"] = o

        def bwd(_m, _gi, go):
            grads["v"] = go[0]

        h1 = block.register_forward_hook(fwd)
        h2 = block.register_full_backward_hook(bwd)

        for p in clip_model.parameters():
            p.requires_grad_(True)
        clip_model.zero_grad(set_to_none=True)

        feat = clip_model.encode_image(pixel).float()
        logit = STATE["head"](STATE["proj"](feat))[0, target_idx]
        logit.backward()

        h1.remove(); h2.remove()
        for p in clip_model.parameters():
            p.requires_grad_(False)

        a, g = acts.get("v"), grads.get("v")
        if a is None or g is None:
            return None
        # open_clip may emit LND or NLD depending on version
        if a.shape[0] != 1 and a.shape[1] == 1:
            a, g = a.permute(1, 0, 2), g.permute(1, 0, 2)
        a, g = a[0].detach(), g[0].detach()

        cam = (a * g.mean(0, keepdim=True)).sum(-1)[1:]      # drop CLS token
        n = int(np.sqrt(cam.numel()))
        if n * n != cam.numel():
            return None
        cam = cam.reshape(n, n).clamp(min=0).cpu().numpy()
        if cam.max() <= 0:
            return None
        cam = cam / cam.max()

        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.cm as cm
        from PIL import Image as PImage

        hm = PImage.fromarray((cam * 255).astype(np.uint8)).resize(
            orig.size, PImage.BICUBIC)
        colored = (cm.get_cmap("jet")(np.array(hm) / 255.0)[..., :3] * 255).astype(np.uint8)
        blend = PImage.blend(orig.convert("RGB"),
                             PImage.fromarray(colored), alpha=0.45)
        buf = io.BytesIO()
        blend.save(buf, format="JPEG", quality=88)
        return base64.b64encode(buf.getvalue()).decode()
    except Exception as e:
        print("grad-cam failed:", e)
        return None


# ══════════════════════════════════════════════════════════════════════════
#  open-vocabulary naming for unknowns
# ══════════════════════════════════════════════════════════════════════════

_BLIP: dict = {}

CAPTION_STOPWORDS = {
    "a", "an", "the", "of", "on", "in", "with", "and", "is", "are", "there", "it",
    "this", "that", "photo", "picture", "image", "close", "up", "closeup", "view",
    "some", "several", "two", "three", "four", "five", "many", "very", "next",
    "to", "at", "for", "from", "by", "its", "sitting", "laying", "lying",
    "holding", "shown", "showing", "top", "side", "front", "back", "background",
    "table", "floor", "ground", "wall", "man", "woman", "person", "people", "hand",
}
_MODIFIERS = {
    "white", "black", "red", "blue", "green", "brown", "yellow", "grey", "gray",
    "silver", "golden", "small", "large", "big", "little", "old", "new", "used",
    "empty", "full", "dirty", "clean", "broken", "crumpled", "torn", "bunch",
    "pile", "group", "pair", "set", "piece", "lot", "couple", "row", "stack",
}


def extract_object_phrase(caption: str) -> str | None:
    words = [w.strip(".,;:'\"()").lower() for w in caption.split()]
    content = [w for w in words if w and w.isalpha() and w not in CAPTION_STOPWORDS]
    if not content:
        return None
    head = None
    for i in range(len(content) - 1, -1, -1):
        if content[i] not in _MODIFIERS:
            head = i
            break
    if head is None:
        return content[-1]
    if head > 0:
        prev = content[head - 1]
        if prev not in _MODIFIERS or prev in {"plastic", "paper", "glass", "metal"}:
            return f"{prev} {content[head]}"
    return content[head]


def caption_image(img: Image.Image) -> tuple[str | None, str | None]:
    try:
        if not _BLIP:
            from transformers import BlipForConditionalGeneration, BlipProcessor
            name = "Salesforce/blip-image-captioning-base"
            _BLIP["proc"] = BlipProcessor.from_pretrained(name)
            _BLIP["model"] = BlipForConditionalGeneration.from_pretrained(
                name).to(DEVICE).eval()
        inp = _BLIP["proc"](images=img, return_tensors="pt").to(DEVICE)
        with torch.no_grad():
            out = _BLIP["model"].generate(**inp, max_new_tokens=20, num_beams=3)
        cap = _BLIP["proc"].decode(out[0], skip_special_tokens=True).strip()
        return cap, extract_object_phrase(cap)
    except Exception as e:
        print("captioning failed:", e)
        return None, None


# ══════════════════════════════════════════════════════════════════════════
#  routes
# ══════════════════════════════════════════════════════════════════════════

@app.get("/")
def root():
    from fastapi.responses import FileResponse
    page = HERE / "static" / "index.html"
    if page.exists():
        return FileResponse(page, media_type="text/html")
    return JSONResponse({"status": "ok", "docs": "/docs", "predict": "POST /predict"})


@app.get("/health")
def health():
    if not STATE.get("ready"):
        raise HTTPException(503, "model not loaded")
    b = STATE["bundle"]
    return {
        "ready": True,
        "device": str(DEVICE),
        "n_classes": b["n_classes"],
        "detector": b["detector"],
        "threshold": round(STATE["threshold"], 4),
        "base_classes": b["base_class_names"],
        "discovered_classes": b["discovered_class_names"],
        "never_seen_classes": b["never_seen_class_names"],
    }


@app.get("/exemplar/{filename}")
def exemplar(filename: str):
    from fastapi.responses import FileResponse
    p = BUNDLE_DIR / "exemplars" / filename
    if not p.exists():
        raise HTTPException(404, "not found")
    return FileResponse(p, media_type="image/jpeg")


@app.post("/predict")
async def predict(file: UploadFile = File(...), explain: bool = True):
    if not STATE.get("ready"):
        raise HTTPException(503, "model not loaded")
    try:
        raw = await file.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception:
        raise HTTPException(400, "could not read the image")

    disp = img.copy()
    disp.thumbnail((384, 384))
    pixel = STATE["preprocess"](img).unsqueeze(0).to(DEVICE)

    with torch.no_grad():
        feat = STATE["clip"].encode_image(pixel).float()
        z = STATE["proj"](feat)
        logits = STATE["head"](z)
        probs = logits.softmax(1)[0]
        score = float(unknown_score(z)[0])
        sims = (F.normalize(z, dim=1) @ STATE["protos"].t())[0]

    thr = STATE["threshold"]
    is_unknown = score > thr
    names = STATE["idx_to_name"]

    # Report the class the DETECTOR chose, not the softmax head.
    # The reject/accept decision is prototype-based, so taking the label from
    # the classifier head lets the two disagree: the headline could read
    # "Pesticide bottle" while every similarity bar and nearest exemplar points
    # at Plastic Cup. Keeping them on the same function makes the explanations
    # consistent with the decision, which is the whole claim about them.
    if STATE["detector"] in ("Prototype", "Mahalanobis"):
        top_idx = int(sims.argmax())
    else:
        top_idx = int(probs.argmax())

    # ---- XAI 1: prototype similarities (the actual decision function) ----
    k = min(5, sims.numel())
    tv, ti = torch.topk(sims, k)
    prototype_similarity = [
        {"class": names.get(int(i), str(int(i))), "similarity": round(float(v), 4)}
        for v, i in zip(tv, ti)
    ]

    result = {
        "is_unknown": bool(is_unknown),
        "rejection": {
            "score": round(score, 4),
            "threshold": round(thr, 4),
            "margin": round(score - thr, 4),
            "detector": STATE["detector"],
            "verdict": "unknown category" if is_unknown else "known category",
        },
        "prediction": None if is_unknown else {
            "class": names.get(top_idx, str(top_idx)),
            # prototype similarity when that is the detector, else softmax
            "confidence": round(
                float(sims[top_idx])
                if STATE["detector"] in ("Prototype", "Mahalanobis")
                else float(probs[top_idx]),
                4,
            ),
            "waste_stream": STATE["idx_to_stream"].get(top_idx),
            "biodegradable": STATE["idx_to_bio"].get(top_idx),
        },
        "nearest_known_class": {
            "class": names.get(int(ti[0]), "?"),
            "similarity": round(float(tv[0]), 4),
        },
        "explanations": {"prototype_similarity": prototype_similarity},
    }

    if explain:
        # ---- XAI 2: Grad-CAM ----
        cam = grad_cam(pixel, top_idx, disp)
        if cam:
            result["explanations"]["grad_cam_base64"] = cam

        # ---- XAI 3: nearest training exemplars ----
        ex = STATE["exemplars"]
        if ex is not None:
            with torch.no_grad():
                s = F.normalize(ex["features"].to(DEVICE), dim=1) @ F.normalize(z, dim=1)[0]
            kk = min(5, s.numel())
            v, i = torch.topk(s, kk)
            result["explanations"]["nearest_exemplars"] = [
                {"url": f"/exemplar/{ex['index'][int(j)]['file']}",
                 "class": ex["index"][int(j)]["class_name"],
                 "similarity": round(float(sv), 4)}
                for sv, j in zip(v, i)
            ]

    # ---- open-vocabulary naming, unknowns only ----
    if is_unknown:
        cap, phrase = caption_image(img)
        result["open_vocabulary_naming"] = {
            "caption": cap,
            "proposed_name": phrase,
            "note": "Proposed by an image-captioning model with no candidate list.",
        }

    return JSONResponse(result)


if __name__ == "__main__":
    import threading
    import webbrowser
    import uvicorn

    PORT = int(os.environ.get("PORT", 7860))
    print("=" * 62)
    print("  Open-World Waste Classification — local demo")
    print("=" * 62)
    print(f"  models cached in : {HERE / 'models'}")
    print(f"  checkpoint       : {BUNDLE_DIR}")
    print()
    print("  First launch downloads CLIP and BLIP (~1.6 GB). After that it")
    print("  runs completely offline.")
    print()
    if os.environ.get("NO_BROWSER"):
        print(f"  Backup interface available at http://localhost:{PORT}")
        print("  The main website runs separately on http://localhost:3000")
    else:
        print(f"  Opening http://localhost:{PORT} in your browser...")
    print("  Leave this window open. Close it to stop.")
    print("=" * 62)

    # The Next.js site is the primary interface, so only auto-open this
    # backup page when the backend is launched on its own.
    if not os.environ.get("NO_BROWSER"):
        threading.Timer(
            14.0, lambda: webbrowser.open(f"http://localhost:{PORT}")
        ).start()
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")