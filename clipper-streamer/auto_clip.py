#!/usr/bin/env python3
"""
YouTube Auto-Clipper CLI & Terminal Dashboard
Mesin pemotong video otomatis berbasis Hybrid Scoring (Heatmap + Transkrip + Audio Peak)
dengan Pre-Export Face Detection, Smart 9:16 Split-Screen, dan Auto-Subtitle.
"""

import argparse
from dataclasses import dataclass, field
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional, Tuple

os.environ["OPENCV_LOG_LEVEL"] = "OFF"
try:
    import cv2
    import numpy as np
    HAS_OPENCV = True
except ImportError:
    HAS_OPENCV = False


# =====================================================================
# TERMINAL UI & FORMATTING
# =====================================================================
class Term:
    """Utilitas tampilan terminal yang bersih, rata, dan konsisten."""
    RESET = "\033[0m"
    BOLD = "\033[1m"
    DIM = "\033[2m"
    CYAN = "\033[36m"
    GREEN = "\033[32m"
    YELLOW = "\033[33m"
    RED = "\033[31m"
    WHITE = "\033[97m"

    WIDTH = 72

    @classmethod
    def clear(cls) -> None:
        os.system("clear" if os.name != "nt" else "cls")

    @classmethod
    def line(cls, char: str = "─") -> None:
        print(f"{cls.DIM}{char * cls.WIDTH}{cls.RESET}")

    @classmethod
    def header(cls, title: str, subtitle: str = "") -> None:
        inner = cls.WIDTH - 2
        print(f"{cls.CYAN}┌{'─' * inner}┐{cls.RESET}")
        print(f"{cls.CYAN}│{cls.RESET}{cls.BOLD}{title.center(inner)}{cls.RESET}{cls.CYAN}│{cls.RESET}")
        if subtitle:
            print(f"{cls.CYAN}│{cls.RESET}{cls.DIM}{subtitle.center(inner)}{cls.RESET}{cls.CYAN}│{cls.RESET}")
        print(f"{cls.CYAN}└{'─' * inner}┘{cls.RESET}")

    @classmethod
    def info(cls, msg: str) -> None:
        print(f"  {cls.CYAN}[INFO]{cls.RESET} {msg}")

    @classmethod
    def check(cls, msg: str) -> None:
        print(f"  {cls.GREEN}[CEK]{cls.RESET}  {msg}")

    @classmethod
    def ok(cls, msg: str) -> None:
        print(f"  {cls.GREEN}[OK]{cls.RESET}   {msg}")

    @classmethod
    def warn(cls, msg: str) -> None:
        print(f"  {cls.YELLOW}[WARN]{cls.RESET} {msg}")

    @classmethod
    def err(cls, msg: str) -> None:
        print(f"  {cls.RED}[ERR]{cls.RESET}  {msg}")

    @classmethod
    def progress(cls, label: str, pct: float, detail: str = "") -> None:
        bar_len = 24
        clamped = max(0.0, min(100.0, pct))
        filled = int(round((clamped / 100.0) * bar_len))
        bar = "█" * filled + "░" * (bar_len - filled)
        extra = f" | {detail}" if detail else ""
        sys.stdout.write(f"\r  {cls.CYAN}{label:<14}{cls.RESET} [{bar}] {clamped:5.1f}%{extra}   ")
        sys.stdout.flush()

    @classmethod
    def clear_line(cls) -> None:
        sys.stdout.write("\r" + (" " * (cls.WIDTH + 12)) + "\r")
        sys.stdout.flush()


# =====================================================================
# DATA MODELS
# =====================================================================
LAYOUT_DESCRIPTIONS: Dict[str, str] = {
    "16:9": "16:9 Original (Landscape Standar)",
    "9:16": "9:16 Vertical Center Crop (TikTok / Reels / Shorts)",
    "9:16-blur": "9:16 Vertical Blur Frame (Layar Penuh + Latar Blur)",
    "9:16-split": "9:16 Gaming Split-Screen (Video Streamer Atas + Game Bawah)",
}

MODE_DESCRIPTIONS: Dict[str, str] = {
    "hybrid": "Hybrid Smart (Heatmap + Transkrip Hook + Penyelarasan Kalimat)",
    "heatmap": "Heatmap Only (Grafik Most Replayed YouTube)",
    "even": "Bagi Rata (Proporsional dari Awal hingga Akhir Video)",
}

FACECAM_CORNERS: Dict[str, str] = {
    "auto": "Otomatis (Deteksi Wajah & Kepala Streamer via OpenCV)",
    "top-left": "Kiri Atas",
    "top-right": "Kanan Atas",
    "mid-right": "Kanan Tengah",
    "bottom-left": "Kiri Bawah",
    "bottom-right": "Kanan Bawah",
}


@dataclass
class ClipConfig:
    """Konfigurasi pemotongan dan pemrosesan video."""
    total_clips: int = 4
    clip_duration: int = 45
    layout: str = "16:9"            # "16:9", "9:16", "9:16-blur", "9:16-split"
    detection_mode: str = "hybrid"  # "hybrid", "heatmap", "even"
    auto_subtitle: bool = False
    facecam_corner: str = "auto"
    pre_roll: int = 10
    min_gap: int = 15
    base_output_dir: str = "."

    @property
    def layout_label(self) -> str:
        return LAYOUT_DESCRIPTIONS.get(self.layout, self.layout)

    @property
    def mode_label(self) -> str:
        return MODE_DESCRIPTIONS.get(self.detection_mode, self.detection_mode)

    @property
    def subtitle_label(self) -> str:
        return "Aktif (Burn-in Subtitle ke Video)" if self.auto_subtitle else "Nonaktif"


@dataclass
class TranscriptSegment:
    """Satu segmen kalimat/ucapan dari transkrip subtitle YouTube."""
    start_sec: float
    end_sec: float
    text: str


@dataclass
class ClipWindow:
    """Rentang waktu satu klip video yang telah dipilih."""
    index: int
    start_sec: float
    end_sec: float
    total_score: Optional[float] = None
    heatmap_score: float = 0.0
    transcript_score: float = 0.0
    hook_preview: str = ""
    reason: str = ""

    @property
    def start_str(self) -> str:
        return format_time(self.start_sec)

    @property
    def end_str(self) -> str:
        return format_time(self.end_sec)

    @property
    def duration(self) -> float:
        return max(0.0, self.end_sec - self.start_sec)


@dataclass
class SplitCropGeometry:
    """Koordinat hasil analisis dan verifikasi pre-export untuk layout 2 video (Split-Screen)."""
    source_w: int
    source_h: int
    cam_x: int
    cam_y: int
    cam_w: int
    cam_h: int
    game_x: int
    game_y: int
    game_w: int
    game_h: int
    top_w: int = 1080
    top_h: int = 680
    bot_w: int = 1080
    bot_h: int = 1240
    face_detected: bool = False
    headroom_px: int = 0
    verification_note: str = ""


@dataclass
class VideoProcessResult:
    """Laporan hasil pemrosesan satu URL video."""
    url: str
    title: str = "Tidak Diketahui"
    folder_path: str = ""
    requested_clips: int = 0
    succeeded_clips: int = 0
    error_message: Optional[str] = None
    saved_files: List[str] = field(default_factory=list)


# =====================================================================
# VALIDATION & SYSTEM UTILITIES
# =====================================================================
YOUTUBE_URL_PATTERN = re.compile(
    r"^(https?://)?(www\.|m\.|music\.)?(youtube\.com/(watch\?v=|shorts/|live/|embed/)|youtu\.be/)[\w\-]+",
    re.IGNORECASE,
)

YUNET_MODEL_URL = (
    "https://github.com/opencv/opencv_zoo/raw/main/models/"
    "face_detection_yunet/face_detection_yunet_2023mar.onnx"
)
YUNET_MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".yunet_face.onnx")

HOOK_KEYWORDS = {
    "kaget": 1.5, "anjir": 1.6, "anjay": 1.4, "astaga": 1.5, "gila": 1.5,
    "gokil": 1.4, "parah": 1.3, "serius": 1.3, "sumpah": 1.4, "lihat": 1.2,
    "liat": 1.2, "tunggu": 1.3, "jangan": 1.3, "awas": 1.5, "mati": 1.4,
    "menang": 1.4, "ketemu": 1.5, "ternyata": 1.4, "rahasia": 1.5, "hampir": 1.4,
    "kenapa": 1.1, "gimana": 1.1, "kok bisa": 1.5, "nggak mungkin": 1.6,
    "gak mungkin": 1.6, "beneran": 1.3, "tolong": 1.5, "lari": 1.4, "kabur": 1.4,
    "pecah": 1.3, "lucu": 1.3, "ngakak": 1.6, "ketawa": 1.4, "tertawa": 1.5,
    "bahaya": 1.4, "auto": 1.1, "legend": 1.3, "bigfoot": 1.5, "hantu": 1.4,
    "jumpscare": 1.7, "clutch": 1.6, "epic": 1.5,
    "wait": 1.3, "what": 1.2, "no way": 1.7, "omg": 1.6, "oh my god": 1.7,
    "wtf": 1.7, "insane": 1.6, "crazy": 1.5, "bro": 1.2, "let's go": 1.6,
    "lets go": 1.6, "look at": 1.3, "watch this": 1.5, "secret": 1.4,
    "actually": 1.2, "impossible": 1.5, "hilarious": 1.5, "laugh": 1.4,
}


def _even(val: float, min_val: int = 2, max_val: int = 99999) -> int:
    """Membulatkan angka ke bilangan genap terdekat dalam rentang [min_val, max_val]."""
    clamped = max(float(min_val), min(float(max_val), val))
    res = int(round(clamped / 2.0) * 2)
    return max(min_val, min(max_val - (max_val % 2), res))


def is_valid_youtube_url(url: str) -> bool:
    return bool(YOUTUBE_URL_PATTERN.match(url.strip()))


def format_time(seconds: float) -> str:
    total_seconds = max(0, int(round(seconds)))
    h = total_seconds // 3600
    m = (total_seconds % 3600) // 60
    s = total_seconds % 60
    return f"{h:02d}:{m:02d}:{s:02d}"


def format_ass_time(seconds: float) -> str:
    sec = max(0.0, seconds)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = min(99, int(round((sec - int(sec)) * 100)))
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def clean_folder_name(title: str, max_length: int = 80) -> str:
    cleaned = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "", title)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" .")
    cleaned = cleaned[:max_length].strip(" .")
    return cleaned or "Video YouTube"


def check_dependencies() -> Tuple[bool, List[str]]:
    missing = [tool for tool in ("yt-dlp", "ffmpeg") if shutil.which(tool) is None]
    return (len(missing) == 0, missing)


def parse_url_inputs(raw_text: str) -> List[str]:
    tokens = re.split(r"[\s,;]+", raw_text.strip())
    urls: List[str] = []
    for token in tokens:
        cleaned = token.strip().strip('"').strip("'")
        if cleaned and cleaned not in urls:
            urls.append(cleaned)
    return urls


def cleanup_partial_files(folder_path: str, prefix: str = "") -> None:
    if not os.path.isdir(folder_path):
        return
    patterns = ["*.part", "*.ytdl", "*_raw.mp4", "*.temp.mp4", "*.ass"]
    for pat in patterns:
        for file_path in glob.glob(os.path.join(folder_path, pat)):
            if not prefix or os.path.basename(file_path).startswith(prefix):
                try:
                    os.remove(file_path)
                except OSError:
                    pass


# =====================================================================
# METADATA & TRANSCRIPT EXTRACTION
# =====================================================================
def fetch_video_metadata(url: str, timeout_sec: int = 60) -> Tuple[Optional[dict[str, Any]], Optional[str]]:
    if not is_valid_youtube_url(url):
        return None, f"Format link YouTube tidak valid: {url}"

    Term.info(f"Mengambil metadata video: {url}")
    cmd = [
        "yt-dlp",
        "--dump-json",
        "--no-warnings",
        "--no-playlist",
        url,
    ]

    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            check=False,
            timeout=timeout_sec,
        )
    except subprocess.TimeoutExpired:
        return None, "Koneksi ke YouTube habis waktu (timeout). Periksa jaringan internet Anda."
    except OSError as exc:
        return None, f"Gagal menjalankan yt-dlp: {exc}"

    if result.returncode != 0:
        stderr_lines = [line.strip() for line in result.stderr.splitlines() if line.strip()]
        detail = stderr_lines[-1] if stderr_lines else "Video tidak dapat diakses."
        return None, f"Gagal mengambil metadata ({detail})"

    try:
        first_line = result.stdout.strip().splitlines()[0]
        return json.loads(first_line), None
    except (json.JSONDecodeError, IndexError) as exc:
        return None, f"Gagal memproses respons JSON dari yt-dlp: {exc}"


def _find_best_json3_url(metadata: dict[str, Any]) -> Optional[str]:
    sub_sources = [
        metadata.get("subtitles") or {},
        metadata.get("automatic_captions") or {},
    ]
    preferred_langs = ["id", "id-ID", "en", "en-US", "en-GB"]
    orig_lang = metadata.get("language")
    if orig_lang and orig_lang not in preferred_langs:
        preferred_langs.insert(0, str(orig_lang))

    for source in sub_sources:
        if not isinstance(source, dict):
            continue
        lang_order = preferred_langs + [k for k in source.keys() if k not in preferred_langs]
        for lang in lang_order:
            tracks = source.get(lang)
            if not isinstance(tracks, list):
                continue
            for track in tracks:
                if isinstance(track, dict) and track.get("ext") == "json3" and track.get("url"):
                    return str(track["url"])
    return None


def fetch_transcript_segments(metadata: dict[str, Any], timeout_sec: int = 15) -> List[TranscriptSegment]:
    json3_url = _find_best_json3_url(metadata)
    if not json3_url:
        return []

    try:
        req = urllib.request.Request(
            json3_url,
            headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"},
        )
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw_data = json.loads(resp.read().decode("utf-8", errors="replace"))
    except (urllib.error.URLError, json.JSONDecodeError, TimeoutError, OSError):
        return []

    events = raw_data.get("events")
    if not isinstance(events, list):
        return []

    segments: List[TranscriptSegment] = []
    for ev in events:
        if not isinstance(ev, dict):
            continue
        segs = ev.get("segs")
        if not isinstance(segs, list):
            continue
        text = "".join(str(s.get("utf8", "")) for s in segs if isinstance(s, dict))
        text = re.sub(r"\s+", " ", text).strip()
        if not text:
            continue

        start_ms = float(ev.get("tStartMs", 0.0))
        dur_ms = float(ev.get("dDurationMs", 2000.0))
        start_sec = max(0.0, start_ms / 1000.0)
        end_sec = max(start_sec + 0.4, (start_ms + dur_ms) / 1000.0)

        if segments and segments[-1].end_sec > start_sec:
            segments[-1].end_sec = max(segments[-1].start_sec + 0.2, start_sec)

        segments.append(TranscriptSegment(start_sec=start_sec, end_sec=end_sec, text=text))

    return segments


# =====================================================================
# HYBRID SMART CLIPPING ENGINE
# =====================================================================
def _score_transcript_window(
    segments: List[TranscriptSegment],
    win_start: float,
    win_end: float,
) -> Tuple[float, str]:
    in_window = [
        s for s in segments
        if s.end_sec > win_start and s.start_sec < win_end
    ]
    if not in_window:
        return 0.0, ""

    full_text = " ".join(s.text for s in in_window)
    lower_text = full_text.lower()
    words = lower_text.split()
    duration = max(1.0, win_end - win_start)

    wps = len(words) / duration
    if wps < 0.4:
        density_score = 0.15
    elif wps <= 3.8:
        density_score = min(1.0, wps / 2.5)
    else:
        density_score = 0.9

    keyword_hits = 0.0
    for kw, weight in HOOK_KEYWORDS.items():
        if kw in lower_text:
            keyword_hits += weight

    if "[tertawa]" in lower_text or "[laughter]" in lower_text or "[applause]" in lower_text:
        keyword_hits += 1.8
    exclamations = full_text.count("!") + full_text.count("?")
    keyword_hits += min(1.5, exclamations * 0.35)

    keyword_score = min(1.0, keyword_hits / 4.5)

    hook_segs = [
        s for s in in_window
        if (win_start - 0.5) <= s.start_sec <= (win_start + 12.0)
    ]
    if not hook_segs:
        hook_segs = in_window[:1]
    hook_text = " ".join(s.text for s in hook_segs).strip()
    hook_lower = hook_text.lower()
    hook_bonus = 0.0
    for kw, weight in HOOK_KEYWORDS.items():
        if kw in hook_lower:
            hook_bonus += weight * 0.25
    if "?" in hook_text or "!" in hook_text:
        hook_bonus += 0.2
    hook_score = min(1.0, 0.3 + hook_bonus)

    combined = (0.40 * density_score) + (0.40 * keyword_score) + (0.20 * hook_score)
    preview = hook_text[:65] + ("..." if len(hook_text) > 65 else "")
    return min(1.0, combined), preview


def _snap_to_sentence_boundaries(
    raw_start: float,
    clip_duration: int,
    video_duration: float,
    segments: List[TranscriptSegment],
) -> Tuple[float, float]:
    if not segments:
        start = max(0.0, min(raw_start, max(0.0, video_duration - clip_duration)))
        end = min(video_duration, start + clip_duration)
        return start, end

    best_start = raw_start
    best_pause = -1.0
    search_min = max(0.0, raw_start - 3.5)
    search_max = min(max(0.0, video_duration - clip_duration), raw_start + 3.5)

    for idx, seg in enumerate(segments):
        if search_min <= seg.start_sec <= search_max:
            prev_end = segments[idx - 1].end_sec if idx > 0 else 0.0
            pause = max(0.0, seg.start_sec - prev_end)
            score = pause - (abs(seg.start_sec - raw_start) * 0.15)
            if score > best_pause:
                best_pause = score
                best_start = seg.start_sec

    start_sec = max(0.0, min(best_start, max(0.0, video_duration - clip_duration)))
    target_end = min(video_duration, start_sec + clip_duration)

    best_end = target_end
    end_min = max(start_sec + max(5.0, clip_duration - 2.0), target_end - 2.0)
    end_max = min(video_duration, target_end + 2.5)

    best_end_gap = -1.0
    for idx, seg in enumerate(segments):
        if end_min <= seg.end_sec <= end_max:
            next_start = segments[idx + 1].start_sec if idx + 1 < len(segments) else video_duration
            pause_after = max(0.0, next_start - seg.end_sec)
            score = pause_after - (abs(seg.end_sec - target_end) * 0.15)
            if score > best_end_gap:
                best_end_gap = score
                best_end = seg.end_sec

    return round(start_sec, 2), round(best_end, 2)


def _select_hybrid_windows(
    heatmap: Optional[List[dict[str, Any]]],
    segments: List[TranscriptSegment],
    chapters: Optional[List[dict[str, Any]]],
    duration: float,
    config: ClipConfig,
) -> List[ClipWindow]:
    clip_dur = config.clip_duration
    max_start = max(0.0, duration - clip_dur)

    step = 3.0 if duration <= 3600 else 6.0
    candidate_peaks: List[float] = []
    t = 0.0
    while t <= max_start:
        candidate_peaks.append(t + config.pre_roll)
        t += step

    if heatmap:
        for seg in heatmap:
            st = float(seg.get("start_time", 0.0))
            candidate_peaks.append(st)

    heatmap_points: List[Tuple[float, float, float]] = []
    if heatmap:
        max_hm = max((float(h.get("value", 0.0)) for h in heatmap), default=1.0) or 1.0
        for h in heatmap:
            st = float(h.get("start_time", 0.0))
            et = float(h.get("end_time", st + 5.0))
            val = float(h.get("value", 0.0)) / max_hm
            heatmap_points.append((st, et, val))

    chapter_starts = [float(c.get("start_time", -999.0)) for c in (chapters or []) if isinstance(c, dict)]

    scored_candidates: List[Tuple[float, float, float, float, float, str, str]] = []
    has_heatmap = len(heatmap_points) > 0
    has_transcript = len(segments) > 0
    sigma = max(4.0, clip_dur * 0.22)
    seen_starts: set[float] = set()

    for peak in candidate_peaks:
        raw_start = max(0.0, min(peak - config.pre_roll, max_start))
        snapped_start, snapped_end = _snap_to_sentence_boundaries(
            raw_start=raw_start,
            clip_duration=clip_dur,
            video_duration=duration,
            segments=segments,
        )
        if snapped_start in seen_starts:
            continue
        seen_starts.add(snapped_start)

        hm_score = 0.0
        if has_heatmap:
            target_peak = snapped_start + config.pre_roll
            weighted_vals: List[float] = []
            raw_vals: List[float] = []
            for st, et, val in heatmap_points:
                if et >= snapped_start and st <= snapped_end:
                    dist = abs(st - target_peak)
                    decay = math.exp(-(dist * dist) / (2.0 * sigma * sigma))
                    weighted_vals.append(val * (0.35 + 0.65 * decay))
                    raw_vals.append(val)
            if weighted_vals:
                hm_score = (0.75 * max(weighted_vals)) + (0.25 * (sum(raw_vals) / len(raw_vals)))

        tr_score = 0.0
        hook_preview = ""
        if has_transcript:
            tr_score, hook_preview = _score_transcript_window(segments, snapped_start, snapped_end)

        ch_bonus = 0.0
        for ch_st in chapter_starts:
            if abs(snapped_start - ch_st) <= 8.0:
                ch_bonus = 0.12
                break

        if has_heatmap and has_transcript:
            total_score = (0.52 * hm_score) + (0.48 * tr_score) + ch_bonus
            if hm_score >= 0.65 and tr_score >= 0.45:
                reason = "Puncak Penonton + Reaksi Suara"
            elif hm_score >= tr_score:
                reason = "Grafik Penonton Tinggi"
            else:
                reason = "Hook Percakapan / Reaksi"
        elif has_heatmap:
            total_score = hm_score + ch_bonus
            reason = "Grafik Penonton Tinggi"
        elif has_transcript:
            total_score = tr_score + ch_bonus
            reason = "Hook Percakapan / Reaksi"
        else:
            total_score = ch_bonus
            reason = "Segmen Terpilih"

        scored_candidates.append((total_score, snapped_start, snapped_end, hm_score, tr_score, hook_preview, reason))

    scored_candidates.sort(key=lambda item: item[0], reverse=True)

    chosen: List[ClipWindow] = []
    for required_distance in (clip_dur + config.min_gap, clip_dur):
        for total_score, snapped_start, snapped_end, hm_score, tr_score, hook_preview, reason in scored_candidates:
            if len(chosen) >= config.total_clips:
                break

            if all(abs(snapped_start - prev.start_sec) >= required_distance for prev in chosen):
                chosen.append(
                    ClipWindow(
                        index=0,
                        start_sec=snapped_start,
                        end_sec=snapped_end,
                        total_score=min(1.0, total_score),
                        heatmap_score=hm_score,
                        transcript_score=tr_score,
                        hook_preview=hook_preview,
                        reason=reason,
                    )
                )
        if len(chosen) >= config.total_clips:
            break

    chosen.sort(key=lambda w: w.start_sec)
    for idx, win in enumerate(chosen, 1):
        win.index = idx

    return chosen


def _select_from_heatmap_only(
    heatmap: List[dict[str, Any]],
    duration: float,
    config: ClipConfig,
) -> List[ClipWindow]:
    sorted_segments = sorted(heatmap, key=lambda x: float(x.get("value", 0.0)), reverse=True)
    chosen: List[Tuple[float, float]] = []
    max_start = max(0.0, duration - config.clip_duration) if duration > 0 else float("inf")

    for required_distance in (config.clip_duration + config.min_gap, config.clip_duration):
        for seg in sorted_segments:
            if len(chosen) >= config.total_clips:
                break
            peak_time = float(seg.get("start_time", 0.0))
            start_sec = max(0.0, min(peak_time - config.pre_roll, max_start))

            if all(abs(start_sec - prev_start) >= required_distance for prev_start, _ in chosen):
                chosen.append((start_sec, float(seg.get("value", 0.0))))

        if len(chosen) >= config.total_clips:
            break

    chosen.sort(key=lambda item: item[0])

    windows: List[ClipWindow] = []
    for idx, (start_sec, score) in enumerate(chosen, 1):
        end_sec = min(duration, start_sec + config.clip_duration) if duration > 0 else (start_sec + config.clip_duration)
        windows.append(
            ClipWindow(
                index=idx,
                start_sec=start_sec,
                end_sec=end_sec,
                total_score=score,
                heatmap_score=score,
                reason="Grafik Most Replayed",
            )
        )
    return windows


def _select_fallback_even(
    duration: float,
    config: ClipConfig,
    segments: Optional[List[TranscriptSegment]] = None,
) -> List[ClipWindow]:
    max_possible_clips = max(1, int(duration // config.clip_duration))
    actual_clips = min(config.total_clips, max_possible_clips)

    if actual_clips < config.total_clips:
        Term.warn(
            f"Durasi video ({format_time(duration)}) hanya cukup untuk {actual_clips} klip "
            f"tanpa tumpang tindih (target awal: {config.total_clips} klip)."
        )

    total_clip_time = actual_clips * config.clip_duration
    slack = max(0.0, duration - total_clip_time)
    gap = slack / (actual_clips + 1)

    windows: List[ClipWindow] = []
    for i in range(actual_clips):
        raw_start = gap * (i + 1) + (i * config.clip_duration)
        if segments:
            start_sec, end_sec = _snap_to_sentence_boundaries(
                raw_start=raw_start,
                clip_duration=config.clip_duration,
                video_duration=duration,
                segments=segments,
            )
        else:
            start_sec = raw_start
            end_sec = min(duration, start_sec + config.clip_duration)

        windows.append(
            ClipWindow(
                index=i + 1,
                start_sec=start_sec,
                end_sec=end_sec,
                reason="Pembagian Proporsional",
            )
        )
    return windows


def select_clip_windows(
    metadata: dict[str, Any],
    segments: List[TranscriptSegment],
    config: ClipConfig,
) -> Tuple[List[ClipWindow], Optional[str]]:
    duration = float(metadata.get("duration") or 0.0)
    heatmap = metadata.get("heatmap")
    chapters = metadata.get("chapters")

    if duration < config.clip_duration:
        return [], (
            f"Durasi video ({int(duration)} detik) lebih pendek dari durasi 1 klip "
            f"yang diminta ({config.clip_duration} detik)."
        )

    if config.detection_mode == "even":
        Term.info("Mode Bagi Rata aktif: membagi rentang waktu video secara proporsional.")
        return _select_fallback_even(duration, config, segments), None

    if config.detection_mode == "heatmap":
        if heatmap:
            Term.info("Mode Heatmap aktif: memilih titik puncak grafik Most Replayed.")
            return _select_from_heatmap_only(heatmap, duration, config), None
        Term.warn("Data Heatmap tidak tersedia pada video ini. Beralih ke pembagian proporsional.")
        return _select_fallback_even(duration, config, segments), None

    signals: List[str] = []
    if heatmap:
        signals.append(f"Heatmap ({len(heatmap)} titik)")
    if segments:
        signals.append(f"Transkrip ({len(segments)} baris kalimat)")
    if chapters:
        signals.append(f"Chapters ({len(chapters)} bab)")

    if heatmap or segments:
        Term.info(f"Analisis Hybrid aktif: menggabungkan {', '.join(signals)}.")
        windows = _select_hybrid_windows(
            heatmap=heatmap,
            segments=segments,
            chapters=chapters,
            duration=duration,
            config=config,
        )
        if windows:
            return windows, None

    Term.warn("Video belum memiliki Heatmap maupun Subtitle otomatis.")
    Term.info("Beralih ke mode cadangan: membagi durasi video secara merata.")
    return _select_fallback_even(duration, config, segments), None


# =====================================================================
# PRE-EXPORT FACE DETECTION & SPLIT-SCREEN GEOMETRY VERIFICATION
# =====================================================================
def _ensure_yunet_model() -> Optional[str]:
    """Memastikan model deteksi wajah ringan YuNet (.onnx) tersedia."""
    if os.path.exists(YUNET_MODEL_PATH) and os.path.getsize(YUNET_MODEL_PATH) > 100_000:
        return YUNET_MODEL_PATH
    try:
        urllib.request.urlretrieve(YUNET_MODEL_URL, YUNET_MODEL_PATH)
        if os.path.exists(YUNET_MODEL_PATH) and os.path.getsize(YUNET_MODEL_PATH) > 100_000:
            return YUNET_MODEL_PATH
    except Exception:
        pass
    return None


def _probe_video_dimensions(video_path: str) -> Tuple[int, int]:
    """Mengambil resolusi asli (width, height) video menggunakan ffprobe."""
    cmd = [
        "ffprobe",
        "-v", "error",
        "-select_streams", "v:0",
        "-show_entries", "stream=width,height",
        "-of", "csv=p=0:s=x",
        video_path,
    ]
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=False, timeout=10)
        if res.returncode == 0 and "x" in res.stdout:
            parts = res.stdout.strip().splitlines()[0].split("x")
            return int(parts[0]), int(parts[1])
    except Exception:
        pass
    return 1280, 720


def _detect_active_gameplay_vertical_bounds(frames: List[Any], ih: int) -> Tuple[int, int]:
    """
    Mendeteksi apakah video memiliki bar hitam (letterbox) di bagian atas/bawah
    agar panel gameplay di bawah tidak menampilkan bar hitam tebal di tengah layar.
    """
    if not HAS_OPENCV or not frames:
        return 0, ih

    max_trim = int(ih * 0.11)
    top_trims: List[int] = []
    bot_trims: List[int] = []

    for frame in frames:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        row_means = np.mean(gray, axis=1)

        top_y = 0
        while top_y < max_trim and row_means[top_y] < 14.0:
            top_y += 1

        bot_y = ih
        while (ih - bot_y) < max_trim and row_means[bot_y - 1] < 14.0:
            bot_y -= 1

        top_trims.append(top_y)
        bot_trims.append(bot_y)

    active_top = int(sorted(top_trims)[len(top_trims) // 2])
    active_bot = int(sorted(bot_trims)[len(bot_trims) // 2])

    if active_bot - active_top < int(ih * 0.70):
        return 0, ih
    return active_top, active_bot


def _matches_corner_hint(fx: float, fy: float, fw: float, fh: float, iw: int, ih: int, corner: str) -> bool:
    """Memeriksa apakah posisi wajah sesuai dengan preferensi area facecam."""
    cx = fx + (fw / 2.0)
    cy = fy + (fh / 2.0)
    if corner == "auto":
        # Streamer facecam umumnya berada di sisi kiri (x < 0.42*iw) atau sisi kanan (x > 0.58*iw)
        return (cx <= iw * 0.44) or (cx >= iw * 0.56)
    if "left" in corner and cx > iw * 0.52:
        return False
    if "right" in corner and cx < iw * 0.48:
        return False
    if "top" in corner and cy > ih * 0.58:
        return False
    if "bottom" in corner and cy < ih * 0.32:
        return False
    return True


def analyze_and_verify_split_framing(video_path: str, config: ClipConfig) -> SplitCropGeometry:
    """
    Menganalisis sampel frame dari video klip SEBELUM export untuk:
    1. Mendeteksi koordinat wajah & kepala streamer secara akurat.
    2. Menghitung kotak potong (crop box) panel atas (Streamer) & panel bawah (Gameplay).
    3. Melakukan verifikasi Pre-Export bahwa kepala/rambut dan dagu/bahu tidak terpotong.
    """
    top_w, top_h = 1080, 680
    bot_w, bot_h = 1080, 1240

    iw, ih = _probe_video_dimensions(video_path)
    sampled_frames: List[Any] = []
    detected_faces: List[Tuple[float, float, float, float]] = []

    if HAS_OPENCV:
        cap = cv2.VideoCapture(video_path)
        if cap.isOpened():
            vid_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or iw)
            vid_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or ih)
            if vid_w > 0 and vid_h > 0:
                iw, ih = vid_w, vid_h

            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
            sample_indices = (
                [int(total_frames * r) for r in (0.12, 0.28, 0.45, 0.62, 0.78, 0.90)]
                if total_frames > 12
                else [0]
            )
            for f_idx in sample_indices:
                if total_frames > 12:
                    cap.set(cv2.CAP_PROP_POS_FRAMES, f_idx)
                ok, frame = cap.read()
                if ok and frame is not None:
                    sampled_frames.append(frame)
            cap.release()

    # 1. Hitung area bersih panel Gameplay (hapus letterbox hitam jika ada)
    act_top, act_bot = _detect_active_gameplay_vertical_bounds(sampled_frames, ih)
    game_h = _even(act_bot - act_top, min_val=2, max_val=ih)
    game_y = max(0, min(ih - game_h, act_top))
    game_w = _even(game_h * (bot_w / bot_h), min_val=2, max_val=iw)
    game_x = max(0, (iw - game_w) // 2)

    # 2. Deteksi Wajah Streamer menggunakan YuNet pada frame sampel
    model_path = _ensure_yunet_model() if HAS_OPENCV else None
    if HAS_OPENCV and model_path and sampled_frames:
        try:
            detector = cv2.FaceDetectorYN.create(model_path, "", (iw, ih), 0.52, 0.3, 5000)
            for frame in sampled_frames:
                _, faces = detector.detect(frame)
                if faces is None or len(faces) == 0:
                    continue
                # Pilih wajah yang berada di zona facecam dengan skor keyakinan & ukuran terbaik
                best_face = None
                best_rank = -1.0
                for f in faces:
                    fx, fy, fw, fh, conf = float(f[0]), float(f[1]), float(f[2]), float(f[3]), float(f[-1])
                    if fw < 24 or fh < 24:
                        continue
                    in_hint = _matches_corner_hint(fx, fy, fw, fh, iw, ih, config.facecam_corner)
                    cx = fx + (fw / 2.0)
                    edge_bonus = 1.35 if (cx <= iw * 0.42 or cx >= iw * 0.58) else 0.75
                    hint_bonus = 1.4 if in_hint else 0.8
                    rank = conf * edge_bonus * hint_bonus * math.sqrt(fw * fh)
                    if rank > best_rank:
                        best_rank = rank
                        best_face = (fx, fy, fw, fh)
                if best_face is not None:
                    detected_faces.append(best_face)
        except Exception:
            pass

    # 3. Jika wajah terdeteksi, ambil median posisi wajah & bangun kotak potong berpusat pada kepala+bahu
    if detected_faces:
        med_fx = sorted(f[0] for f in detected_faces)[len(detected_faces) // 2]
        med_fy = sorted(f[1] for f in detected_faces)[len(detected_faces) // 2]
        med_fw = sorted(f[2] for f in detected_faces)[len(detected_faces) // 2]
        med_fh = sorted(f[3] for f in detected_faces)[len(detected_faces) // 2]

        # Tinggi kotak potong: 0.55*fh di atas dahi (ruang kepala & rambut) + 1.0*fh wajah + 0.80*fh leher/bahu
        target_cam_h = max(ih * 0.18, min(ih * 0.44, med_fh * 2.35))
        cam_h = _even(target_cam_h, min_val=60, max_val=ih)
        cam_w = _even(cam_h * (top_w / top_h), min_val=80, max_val=iw)

        # Tempatkan batas atas kotak potong 0.55*fh di atas dahi agar rambut/kepala utuh
        desired_top_y = med_fy - (0.55 * med_fh)
        cam_y = int(round(max(0.0, min(float(ih - cam_h), desired_top_y))))

        # Verifikasi Pre-Export 1: Pastikan kepala tidak terpotong (minimal headroom 0.38*fh di atas dahi)
        min_safe_headroom = int(round(0.38 * med_fh))
        actual_headroom = int(round(med_fy - cam_y))
        if actual_headroom < min_safe_headroom:
            cam_y = max(0, int(round(med_fy - (0.55 * med_fh))))
            actual_headroom = int(round(med_fy - cam_y))

        # Verifikasi Pre-Export 2: Pastikan dagu dan bahu masuk ke dalam kotak potong
        face_bottom = med_fy + med_fh
        if (cam_y + cam_h) < int(round(face_bottom + 0.35 * med_fh)):
            needed_h = (face_bottom + 0.55 * med_fh) - cam_y
            cam_h = _even(min(float(ih - cam_y), needed_h), min_val=60, max_val=ih)
            cam_w = _even(cam_h * (top_w / top_h), min_val=80, max_val=iw)

        # Pusatkan secara horizontal pada titik tengah wajah streamer
        face_cx = med_fx + (med_fw / 2.0)
        desired_left_x = face_cx - (cam_w / 2.0)
        cam_x = int(round(max(0.0, min(float(iw - cam_w), desired_left_x))))

        note = (
            f"Wajah streamer terdeteksi ({int(med_fx)},{int(med_fy)}) | "
            f"Crop Streamer: {cam_w}x{cam_h} di ({cam_x},{cam_y}) | "
            f"Ruang Kepala: +{actual_headroom}px (Aman)"
        )
        return SplitCropGeometry(
            source_w=iw,
            source_h=ih,
            cam_x=cam_x,
            cam_y=cam_y,
            cam_w=cam_w,
            cam_h=cam_h,
            game_x=game_x,
            game_y=game_y,
            game_w=game_w,
            game_h=game_h,
            top_w=top_w,
            top_h=top_h,
            bot_w=bot_w,
            bot_h=bot_h,
            face_detected=True,
            headroom_px=actual_headroom,
            verification_note=note,
        )

    # 4. Fallback cerdas jika wajah tidak terdeteksi (misal streamer tanpa cam / VTuber)
    # Ukuran proporsional dengan offset vertikal aman (tidak menempel ke dasar HUD bawah)
    cam_h = _even(ih * 0.34, min_val=60, max_val=ih)
    cam_w = _even(cam_h * (top_w / top_h), min_val=80, max_val=iw)
    corner = config.facecam_corner

    if corner == "top-left":
        cam_x, cam_y = 0, int(ih * 0.04)
    elif corner == "top-right":
        cam_x, cam_y = iw - cam_w, int(ih * 0.04)
    elif corner == "bottom-left":
        # Geser ke atas 18% dari batas bawah agar kepala streamer di atas HUD tidak terpotong
        cam_x, cam_y = 0, max(0, ih - cam_h - int(ih * 0.18))
    elif corner in ("bottom-right", "mid-right", "auto"):
        cam_x, cam_y = iw - cam_w, max(0, ih - cam_h - int(ih * 0.18))
    else:
        cam_x, cam_y = 0, int(ih * 0.04)

    note = (
        f"Mode Fallback ({corner}) | Crop Streamer: {cam_w}x{cam_h} di ({cam_x},{cam_y}) | "
        f"Crop Game: {game_w}x{game_h}"
    )
    return SplitCropGeometry(
        source_w=iw,
        source_h=ih,
        cam_x=cam_x,
        cam_y=cam_y,
        cam_w=cam_w,
        cam_h=cam_h,
        game_x=game_x,
        game_y=game_y,
        game_w=game_w,
        game_h=game_h,
        top_w=top_w,
        top_h=top_h,
        bot_w=bot_w,
        bot_h=bot_h,
        face_detected=False,
        headroom_px=0,
        verification_note=note,
    )


# =====================================================================
# AUTO-SUBTITLE (.ASS GENERATOR)
# =====================================================================
def _escape_ass_text(text: str) -> str:
    cleaned = text.replace("\\", "").replace("{", "(").replace("}", ")")
    return cleaned.strip()


def generate_ass_subtitle_file(
    segments: List[TranscriptSegment],
    clip_start: float,
    clip_end: float,
    ass_path: str,
    is_vertical: bool = True,
) -> bool:
    clip_segs = [
        s for s in segments
        if s.end_sec > clip_start and s.start_sec < clip_end
    ]
    if not clip_segs:
        return False

    play_res_x = 1080 if is_vertical else 1920
    play_res_y = 1920 if is_vertical else 1080
    font_size = 64 if is_vertical else 52
    margin_v = 340 if is_vertical else 90

    header = (
        "[Script Info]\n"
        "ScriptType: v4.00+\n"
        f"PlayResX: {play_res_x}\n"
        f"PlayResY: {play_res_y}\n"
        "WrapStyle: 1\n"
        "ScaledBorderAndShadow: yes\n\n"
        "[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding\n"
        f"Style: Clipper,DejaVu Sans,{font_size},&H0000FFFF,&H00FFFFFF,&H00000000,&H80000000,"
        f"-1,0,0,0,100,100,1,0,1,4.5,1.5,2,60,60,{margin_v},1\n\n"
        "[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )

    dialogue_lines: List[str] = []
    max_words_per_chunk = 4 if is_vertical else 7

    for seg in clip_segs:
        rel_start = max(0.0, seg.start_sec - clip_start)
        rel_end = min(clip_end - clip_start, seg.end_sec - clip_start)
        if rel_end - rel_start < 0.15:
            continue

        words = seg.text.split()
        if not words:
            continue

        chunks = [
            " ".join(words[i:i + max_words_per_chunk])
            for i in range(0, len(words), max_words_per_chunk)
        ]
        chunk_dur = (rel_end - rel_start) / len(chunks)

        for idx, chunk_text in enumerate(chunks):
            c_start = rel_start + (idx * chunk_dur)
            c_end = c_start + chunk_dur
            safe_txt = _escape_ass_text(chunk_text).upper()
            if not safe_txt:
                continue
            dialogue_lines.append(
                f"Dialogue: 0,{format_ass_time(c_start)},{format_ass_time(c_end)},Clipper,,0,0,0,,{safe_txt}"
            )

    if not dialogue_lines:
        return False

    try:
        with open(ass_path, "w", encoding="utf-8") as f:
            f.write(header + "\n".join(dialogue_lines) + "\n")
        return True
    except OSError:
        return False


# =====================================================================
# AUDIO EXCITEMENT VERIFICATION (FFMPEG RMS SCANNER)
# =====================================================================
def measure_audio_peak_db(video_file: str) -> Optional[float]:
    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-i", video_file,
        "-af", "volumedetect",
        "-vn",
        "-f", "null",
        "-",
    ]
    try:
        res = subprocess.run(cmd, capture_output=True, text=True, check=False, timeout=25)
    except (OSError, subprocess.TimeoutExpired):
        return None

    match = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", res.stderr)
    if match:
        try:
            return float(match.group(1))
        except ValueError:
            return None
    return None


# =====================================================================
# DOWNLOAD & FFMPEG LAYOUT PROCESSING
# =====================================================================
def _escape_ffmpeg_filter_path(path: str) -> str:
    escaped = path.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
    return escaped


def build_ffmpeg_postprocess_cmd(
    input_file: str,
    output_file: str,
    config: ClipConfig,
    ass_file: Optional[str] = None,
    split_geom: Optional[SplitCropGeometry] = None,
) -> List[str]:
    """
    Membangun perintah FFmpeg satu tahap (single-pass) untuk mengubah tata letak
    (16:9, 9:16 Center, 9:16 Blur, atau 9:16 Gaming Split-Screen yang sudah diverifikasi)
    sekaligus burn-in subtitle jika diaktifkan.
    """
    ass_filter = ""
    if ass_file and os.path.exists(ass_file):
        escaped_ass = _escape_ffmpeg_filter_path(ass_file)
        ass_filter = f",ass='{escaped_ass}'"

    base_cmd = [
        "ffmpeg",
        "-y",
        "-hide_banner",
        "-loglevel", "error",
        "-i", input_file,
    ]

    if config.layout == "9:16":
        vf = (
            "crop=trunc(min(iw\\,ih*9/16)/2)*2:trunc(min(ih\\,iw*16/9)/2)*2:(iw-ow)/2:(ih-oh)/2,"
            f"scale=1080:1920:flags=lanczos,setsar=1{ass_filter}"
        )
        base_cmd += ["-vf", vf]

    elif config.layout == "9:16-blur":
        fc = (
            "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=28[bg];"
            "[0:v]scale=1080:-2:force_original_aspect_ratio=decrease[fg];"
            f"[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1{ass_filter}[outv]"
        )
        base_cmd += ["-filter_complex", fc, "-map", "[outv]", "-map", "0:a?"]

    elif config.layout == "9:16-split":
        geom = split_geom or analyze_and_verify_split_framing(input_file, config)
        fc = (
            f"[0:v]crop={geom.cam_w}:{geom.cam_h}:{geom.cam_x}:{geom.cam_y},"
            f"scale={geom.top_w}:{geom.top_h}:flags=lanczos,"
            f"drawbox=x=0:y={geom.top_h - 6}:w={geom.top_w}:h=6:color=black@0.85:t=fill[cam];"
            f"[0:v]crop={geom.game_w}:{geom.game_h}:{geom.game_x}:{geom.game_y},"
            f"scale={geom.bot_w}:{geom.bot_h}:flags=lanczos[game];"
            f"[cam][game]vstack=inputs=2,setsar=1{ass_filter}[outv]"
        )
        base_cmd += ["-filter_complex", fc, "-map", "[outv]", "-map", "0:a?"]

    else:
        vf = ass_filter.lstrip(",") if ass_filter else "null"
        base_cmd += ["-vf", vf]

    base_cmd += [
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "22",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "160k",
        "-movflags", "+faststart",
        output_file,
    ]
    return base_cmd


def _run_ytdlp_with_progress(dl_cmd: List[str], clip_idx: int, total_clips: int) -> Tuple[bool, str]:
    pct_pattern = re.compile(r"(\d+(?:\.\d+)?)%")
    speed_pattern = re.compile(r"at\s+([\d.]+\s*[KMG]i?B/s)")
    last_err = ""

    try:
        proc = subprocess.Popen(
            dl_cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
        )
    except OSError as exc:
        return False, f"Gagal menjalankan yt-dlp: {exc}"

    label = f"Unduh [{clip_idx}/{total_clips}]"
    Term.progress(label, 0.0, "Menyiapkan stream...")

    try:
        assert proc.stdout is not None
        for raw_line in proc.stdout:
            line = raw_line.strip()
            if not line:
                continue
            if "ERROR:" in line:
                last_err = line.split("ERROR:", 1)[-1].strip()
            pct_match = pct_pattern.search(line)
            if pct_match:
                pct = float(pct_match.group(1))
                spd_match = speed_pattern.search(line)
                spd = spd_match.group(1) if spd_match else "memotong..."
                Term.progress(label, pct, spd)
        proc.wait()
    except KeyboardInterrupt:
        proc.terminate()
        proc.wait()
        Term.clear_line()
        raise

    Term.clear_line()
    if proc.returncode == 0:
        return True, ""
    return False, (last_err or "Unduhan segmen gagal.")


def download_and_process_clip(
    url: str,
    window: ClipWindow,
    total_clips: int,
    output_file: str,
    config: ClipConfig,
    segments: List[TranscriptSegment],
) -> Tuple[bool, Optional[str], Optional[float]]:
    """
    Mengunduh potongan klip dengan yt-dlp, menjalankan pemeriksaan framing Pre-Export
    (khususnya untuk tata letak 2 video Split-Screen agar kepala streamer tidak terpotong),
    lalu mengekspor video final dengan FFmpeg.
    """
    need_postprocess = (config.layout != "16:9") or config.auto_subtitle
    target_dir = os.path.dirname(os.path.abspath(output_file))

    if need_postprocess:
        fd, temp_raw_path = tempfile.mkstemp(suffix="_raw.mp4", dir=target_dir)
        os.close(fd)
        os.unlink(temp_raw_path)
    else:
        temp_raw_path = output_file

    dl_cmd = [
        "yt-dlp",
        "--no-warnings",
        "--no-playlist",
        "--newline",
        "--progress",
        "--concurrent-fragments", "4",
        "--download-sections", f"*{window.start_str}-{window.end_str}",
        "-f", "bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
        "--merge-output-format", "mp4",
        "--force-keyframes-at-cuts",
        "--force-overwrites",
        "-o", temp_raw_path,
        url,
    ]

    ok, err_msg = _run_ytdlp_with_progress(dl_cmd, window.index, total_clips)
    file_ready = ok and os.path.exists(temp_raw_path) and os.path.getsize(temp_raw_path) > 0

    if not file_ready:
        cleanup_partial_files(target_dir)
        return False, (err_msg or "File hasil unduhan kosong."), None

    if not need_postprocess:
        mean_db = measure_audio_peak_db(output_file)
        return True, None, mean_db

    # Tahap Pemeriksaan Pre-Export untuk mode 2 Video (Gaming Split-Screen)
    split_geom: Optional[SplitCropGeometry] = None
    if config.layout == "9:16-split":
        Term.progress(f"Cek [{window.index}/{total_clips}]", 25.0, "Mendeteksi posisi wajah & kepala streamer...")
        split_geom = analyze_and_verify_split_framing(temp_raw_path, config)
        Term.clear_line()
        Term.check(split_geom.verification_note)

    # Siapkan file subtitle ASS jika Auto-Subtitle aktif
    ass_temp_path: Optional[str] = None
    if config.auto_subtitle and segments:
        fd_ass, ass_temp_path = tempfile.mkstemp(suffix=".ass", dir=target_dir)
        os.close(fd_ass)
        has_sub = generate_ass_subtitle_file(
            segments=segments,
            clip_start=window.start_sec,
            clip_end=window.end_sec,
            ass_path=ass_temp_path,
            is_vertical=(config.layout != "16:9"),
        )
        if not has_sub:
            try:
                os.remove(ass_temp_path)
            except OSError:
                pass
            ass_temp_path = None

    Term.progress(f"Render [{window.index}/{total_clips}]", 60.0, f"FFmpeg ({config.layout})")
    ff_cmd = build_ffmpeg_postprocess_cmd(
        input_file=temp_raw_path,
        output_file=output_file,
        config=config,
        ass_file=ass_temp_path,
        split_geom=split_geom,
    )

    try:
        res = subprocess.run(ff_cmd, capture_output=True, text=True, check=False)
    except OSError as exc:
        Term.clear_line()
        cleanup_partial_files(target_dir)
        return False, f"Gagal menjalankan FFmpeg: {exc}", None

    Term.clear_line()

    for tmp in (temp_raw_path, ass_temp_path):
        if tmp and os.path.exists(tmp):
            try:
                os.remove(tmp)
            except OSError:
                pass

    if res.returncode == 0 and os.path.exists(output_file) and os.path.getsize(output_file) > 0:
        out_w, out_h = _probe_video_dimensions(output_file)
        expected_size = (1080, 1920) if config.layout != "16:9" else (out_w, out_h)
        if (out_w, out_h) != expected_size:
            Term.warn(f"Resolusi output ({out_w}x{out_h}) berbeda dari target ({expected_size[0]}x{expected_size[1]}).")
        mean_db = measure_audio_peak_db(output_file)
        return True, None, mean_db

    ff_err = res.stderr.strip().splitlines()[-1] if res.stderr.strip() else "Proses FFmpeg gagal."
    return False, ff_err, None


# =====================================================================
# VIDEO PROCESSING ORCHESTRATOR
# =====================================================================
def process_single_video(url: str, config: ClipConfig) -> VideoProcessResult:
    report = VideoProcessResult(url=url, requested_clips=config.total_clips)

    metadata, err = fetch_video_metadata(url)
    if err or not metadata:
        report.error_message = err or "Metadata tidak ditemukan."
        Term.err(report.error_message)
        return report

    if metadata.get("is_live"):
        report.error_message = "Video masih berstatus Live Stream aktif. Tunggu hingga stream berakhir."
        Term.err(report.error_message)
        return report

    raw_title = str(metadata.get("title") or "Video YouTube")
    report.title = raw_title
    duration = float(metadata.get("duration") or 0.0)

    segments: List[TranscriptSegment] = []
    if config.detection_mode == "hybrid" or config.auto_subtitle:
        segments = fetch_transcript_segments(metadata)

    folder_name = clean_folder_name(raw_title)
    video_folder = os.path.join(config.base_output_dir, folder_name)
    report.folder_path = video_folder

    windows, win_err = select_clip_windows(metadata=metadata, segments=segments, config=config)
    if win_err or not windows:
        report.error_message = win_err or "Tidak ada segmen klip yang dapat dipotong."
        Term.err(report.error_message)
        return report

    try:
        os.makedirs(video_folder, exist_ok=True)
    except OSError as exc:
        report.error_message = f"Gagal membuat direktori '{video_folder}': {exc}"
        Term.err(report.error_message)
        return report

    print()
    Term.line("─")
    print(f"  {Term.BOLD}Judul Video{Term.RESET}  : {raw_title}")
    print(f"  {Term.BOLD}Durasi Total{Term.RESET} : {format_time(duration)} ({int(duration)} detik)")
    print(f"  {Term.BOLD}Folder Simpan{Term.RESET}: {video_folder}")
    print(f"  {Term.BOLD}Tata Letak{Term.RESET}   : {config.layout_label}")
    print(f"  {Term.BOLD}Mode Deteksi{Term.RESET} : {config.mode_label}")
    print(f"  {Term.BOLD}Subtitle{Term.RESET}     : {config.subtitle_label}")
    Term.line("─")

    for win in windows:
        clip_filename = f"video {win.index}.mp4"
        output_path = os.path.join(video_folder, clip_filename)

        score_txt = f" | Skor: {win.total_score:.2f}" if win.total_score is not None else ""
        reason_txt = f" ({win.reason})" if win.reason else ""
        print(
            f"\n  {Term.BOLD}[Klip {win.index}/{len(windows)}]{Term.RESET} "
            f"{win.start_str} - {win.end_str} ({int(round(win.duration))}d)"
            f"{Term.CYAN}{score_txt}{reason_txt}{Term.RESET} -> {Term.BOLD}{clip_filename}{Term.RESET}"
        )
        if win.hook_preview:
            print(f"  {Term.DIM}Kutipan: \"{win.hook_preview}\"{Term.RESET}")

        ok, dl_err, mean_db = download_and_process_clip(
            url=url,
            window=win,
            total_clips=len(windows),
            output_file=output_path,
            config=config,
            segments=segments,
        )

        if ok:
            db_info = f" (Level Audio: {mean_db:.1f} dB)" if mean_db is not None else ""
            Term.ok(f"Tersimpan: {output_path}{Term.DIM}{db_info}{Term.RESET}")
            report.succeeded_clips += 1
            report.saved_files.append(output_path)
        else:
            Term.err(f"Gagal memproses {clip_filename}: {dl_err}")

    return report


def process_batch_videos(urls: List[str], config: ClipConfig) -> List[VideoProcessResult]:
    deps_ok, missing = check_dependencies()
    if not deps_ok:
        Term.err(f"Dependensi sistem belum terpasang: {', '.join(missing)}")
        print("  Instal dengan perintah: sudo apt install ffmpeg && pip install -U yt-dlp")
        return []

    results: List[VideoProcessResult] = []
    total_urls = len(urls)

    for idx, url in enumerate(urls, 1):
        print()
        Term.header(f"MEMPROSES VIDEO {idx} DARI {total_urls}", url)
        try:
            res = process_single_video(url, config)
            results.append(res)
        except KeyboardInterrupt:
            print()
            Term.warn("Proses dihentikan oleh pengguna (Ctrl+C). Membersihkan file sementara...")
            for r in results:
                if r.folder_path:
                    cleanup_partial_files(r.folder_path)
            break
        except Exception as exc:
            Term.err(f"Kesalahan tak terduga pada URL {url}: {exc}")
            results.append(VideoProcessResult(url=url, error_message=str(exc)))

    print()
    Term.header("RINGKASAN HASIL PEMROSESAN")
    total_clips_saved = 0
    for idx, res in enumerate(results, 1):
        total_clips_saved += res.succeeded_clips
        if res.error_message:
            print(f"  {idx}. {Term.RED}[GAGAL]{Term.RESET}  {res.url}")
            print(f"     Alasan : {res.error_message}")
        else:
            print(f"  {idx}. {Term.GREEN}[SUKSES]{Term.RESET} {Term.BOLD}{res.title}{Term.RESET}")
            print(f"     Klip   : {res.succeeded_clips}/{res.requested_clips} file tersimpan")
            print(f"     Folder : {Term.CYAN}{res.folder_path}{Term.RESET}")
    Term.line("─")
    print(f"  Total klip berhasil dibuat: {Term.BOLD}{total_clips_saved} file video{Term.RESET}\n")
    return results


# =====================================================================
# INTERACTIVE TERMINAL DASHBOARD
# =====================================================================
def prompt_urls() -> List[str]:
    print(f"\n  {Term.BOLD}INPUT LINK YOUTUBE{Term.RESET}")
    print("  Masukkan 1 link, beberapa link (pisahkan dengan spasi/koma), atau path file .txt")
    raw = input(f"  {Term.CYAN}>{Term.RESET} Link / File: ").strip()
    if not raw:
        return []

    if os.path.isfile(raw):
        try:
            with open(raw, "r", encoding="utf-8") as f:
                lines = [line.strip() for line in f if line.strip() and not line.strip().startswith("#")]
            urls = parse_url_inputs("\n".join(lines))
            Term.info(f"Memuat {len(urls)} link dari file '{raw}'.")
            return urls
        except OSError as exc:
            Term.err(f"Gagal membaca file '{raw}': {exc}")
            return []

    return parse_url_inputs(raw)


def prompt_clip_count(current: int) -> int:
    print(f"\n  {Term.BOLD}JUMLAH KLIP PER VIDEO{Term.RESET}")
    print("  Pilihan umum: 2, 4, 6, 10 (atau ketik angka berapa saja)")
    raw = input(f"  {Term.CYAN}>{Term.RESET} Jumlah klip [default: {current}]: ").strip()
    if not raw:
        return current
    try:
        val = int(raw)
        if val <= 0:
            Term.warn("Jumlah klip minimal 1. Menggunakan nilai sebelumnya.")
            return current
        return val
    except ValueError:
        Term.warn("Input harus berupa angka. Menggunakan nilai sebelumnya.")
        return current


def prompt_clip_duration(current: int) -> int:
    print(f"\n  {Term.BOLD}DURASI SETIAP KLIP (DETIK){Term.RESET}")
    print("  Pilihan umum: 30, 45, 60 (atau ketik durasi bebas, minimal 5 detik)")
    raw = input(f"  {Term.CYAN}>{Term.RESET} Durasi detik [default: {current}]: ").strip()
    if not raw:
        return current
    try:
        val = int(raw)
        if val < 5:
            Term.warn("Durasi klip minimal 5 detik. Menggunakan nilai sebelumnya.")
            return current
        return val
    except ValueError:
        Term.warn("Input harus berupa angka. Menggunakan nilai sebelumnya.")
        return current


def prompt_layout(config: ClipConfig) -> None:
    print(f"\n  {Term.BOLD}PILIH TATA LETAK & RASIO VIDEO{Term.RESET}")
    print("  [1] 16:9 Original            - Format standar YouTube (Landscape)")
    print("  [2] 9:16 Vertical Crop       - Potong tengah vertikal (TikTok / Reels / Shorts)")
    print("  [3] 9:16 Vertical Blur Frame - Video utuh di tengah + latar belakang blur vertikal")
    print("  [4] 9:16 Gaming Split-Screen - Video Streamer di Atas + Gameplay di Bawah (Auto Face-Check)")

    mapping = {"1": "16:9", "2": "9:16", "3": "9:16-blur", "4": "9:16-split"}
    rev_map = {v: k for k, v in mapping.items()}
    default_key = rev_map.get(config.layout, "1")

    raw = input(f"  {Term.CYAN}>{Term.RESET} Pilih [1-4, default: {default_key}]: ").strip()
    if raw in mapping:
        config.layout = mapping[raw]
    elif raw in LAYOUT_DESCRIPTIONS:
        config.layout = raw

    if config.layout == "9:16-split":
        print(f"\n  {Term.BOLD}MODE DETEKSI POSISI FACECAM STREAMER{Term.RESET}")
        print("  [1] Otomatis Deteksi Wajah & Kepala (Rekomendasi - Mencegah Kepala Terpotong)")
        print("  [2] Kiri Atas     [3] Kanan Atas     [4] Kanan Tengah")
        print("  [5] Kiri Bawah    [6] Kanan Bawah")
        c_map = {
            "1": "auto",
            "2": "top-left",
            "3": "top-right",
            "4": "mid-right",
            "5": "bottom-left",
            "6": "bottom-right",
        }
        c_raw = input(f"  {Term.CYAN}>{Term.RESET} Pilih posisi facecam [1-6, default: 1]: ").strip()
        if c_raw in c_map:
            config.facecam_corner = c_map[c_raw]


def prompt_detection_mode(current: str) -> str:
    print(f"\n  {Term.BOLD}MODE DETEKSI MOMEN MENARIK{Term.RESET}")
    print("  [1] Hybrid Smart - Gabungan Heatmap + Transkrip Hook + Penyelarasan Kalimat (Rekomendasi)")
    print("  [2] Heatmap Only - Hanya melihat grafik Most Replayed YouTube")
    print("  [3] Bagi Rata    - Membagi durasi video secara merata dari awal ke akhir")
    mapping = {"1": "hybrid", "2": "heatmap", "3": "even"}
    rev_map = {v: k for k, v in mapping.items()}
    default_key = rev_map.get(current, "1")

    raw = input(f"  {Term.CYAN}>{Term.RESET} Pilih [1-3, default: {default_key}]: ").strip()
    return mapping.get(raw, current)


def render_dashboard(config: ClipConfig) -> None:
    deps_ok, missing = check_dependencies()
    vision_status = " + OpenCV Face-Check" if HAS_OPENCV else ""
    dep_text = (
        f"{Term.GREEN}Siap (yt-dlp & ffmpeg{vision_status} aktif){Term.RESET}"
        if deps_ok
        else f"{Term.RED}Belum Lengkap (Kurang: {', '.join(missing)}){Term.RESET}"
    )

    Term.header(
        "YOUTUBE AUTO-CLIPPER DASHBOARD",
        "Hybrid Moment Detection  |  Pre-Export Face Verification  |  9:16 Split",
    )
    print(f"  {Term.BOLD}Status Sistem{Term.RESET}     : {dep_text}")
    Term.line("─")
    print(f"  {Term.BOLD}KONFIGURASI AKTIF{Term.RESET}")
    print(f"  • Mode Deteksi    : {Term.CYAN}{config.mode_label}{Term.RESET}")
    print(f"  • Jumlah Klip     : {Term.GREEN}{config.total_clips} klip{Term.RESET} per video")
    print(f"  • Durasi per Klip : {Term.GREEN}{config.clip_duration} detik{Term.RESET} (Pre-roll: -{config.pre_roll}d sebelum puncak)")
    print(f"  • Tata Letak      : {Term.YELLOW}{config.layout_label}{Term.RESET}")
    if config.layout == "9:16-split":
        print(f"  • Deteksi Facecam : {FACECAM_CORNERS.get(config.facecam_corner, config.facecam_corner)}")
    print(f"  • Auto-Subtitle   : {Term.CYAN if config.auto_subtitle else Term.DIM}{config.subtitle_label}{Term.RESET}")
    print(f"  • Folder Output   : {os.path.abspath(config.base_output_dir)}")
    print(f"  • Pola Penamaan   : {Term.DIM}<Judul Video>/video 1.mp4, video 2.mp4, dst.{Term.RESET}")
    Term.line("─")
    print(f"  {Term.BOLD}MENU NAVIGASI{Term.RESET}")
    print(f"  {Term.CYAN}[1]{Term.RESET} Mulai Auto-Clip (Input Link & Konfirmasi Pengaturan)")
    print(f"  {Term.CYAN}[2]{Term.RESET} Eksekusi Cepat  (Langsung Input Link dengan Konfigurasi Aktif)")
    print(f"  {Term.CYAN}[3]{Term.RESET} Ubah Jumlah & Durasi Klip   ({config.total_clips} klip @ {config.clip_duration} detik)")
    print(f"  {Term.CYAN}[4]{Term.RESET} Ubah Tata Letak / Rasio     ({config.layout})")
    print(f"  {Term.CYAN}[5]{Term.RESET} Ubah Mode Deteksi Momen     ({config.detection_mode})")
    print(f"  {Term.CYAN}[6]{Term.RESET} Toggle Auto-Subtitle        ({'ON' if config.auto_subtitle else 'OFF'})")
    print(f"  {Term.CYAN}[7]{Term.RESET} Ubah Direktori Output       ({config.base_output_dir})")
    print(f"  {Term.CYAN}[0]{Term.RESET} Keluar")
    Term.line("─")


def run_interactive_dashboard(initial_config: Optional[ClipConfig] = None) -> None:
    config = initial_config or ClipConfig()

    while True:
        try:
            Term.clear()
            render_dashboard(config)
            choice = input(f"  {Term.BOLD}Pilih menu [0-7]:{Term.RESET} ").strip()

            if choice == "1":
                urls = prompt_urls()
                if not urls:
                    Term.warn("Tidak ada link yang dimasukkan.")
                    input("\n  Tekan Enter untuk kembali ke menu...")
                    continue
                config.total_clips = prompt_clip_count(config.total_clips)
                config.clip_duration = prompt_clip_duration(config.clip_duration)
                prompt_layout(config)
                sub_ans = input(
                    f"\n  {Term.CYAN}>{Term.RESET} Aktifkan Auto-Subtitle pada video? [y/N, default: "
                    f"{'Y' if config.auto_subtitle else 'N'}]: "
                ).strip().lower()
                if sub_ans in ("y", "yes", "ya", "1"):
                    config.auto_subtitle = True
                elif sub_ans in ("n", "no", "tidak", "0"):
                    config.auto_subtitle = False

                process_batch_videos(urls, config)
                input("  Tekan Enter untuk kembali ke Dashboard...")

            elif choice == "2":
                urls = prompt_urls()
                if not urls:
                    Term.warn("Tidak ada link yang dimasukkan.")
                    input("\n  Tekan Enter untuk kembali ke menu...")
                    continue
                process_batch_videos(urls, config)
                input("  Tekan Enter untuk kembali ke Dashboard...")

            elif choice == "3":
                config.total_clips = prompt_clip_count(config.total_clips)
                config.clip_duration = prompt_clip_duration(config.clip_duration)

            elif choice == "4":
                prompt_layout(config)

            elif choice == "5":
                config.detection_mode = prompt_detection_mode(config.detection_mode)

            elif choice == "6":
                config.auto_subtitle = not config.auto_subtitle

            elif choice == "7":
                new_dir = input(
                    f"\n  {Term.CYAN}>{Term.RESET} Masukkan path folder output [default: {config.base_output_dir}]: "
                ).strip()
                if new_dir:
                    config.base_output_dir = new_dir

            elif choice in ("0", "q", "exit", "keluar"):
                print("\n  Program ditutup.\n")
                break

            else:
                Term.warn("Pilihan tidak valid. Masukkan angka 0 sampai 7.")
                input("\n  Tekan Enter untuk melanjutkan...")

        except (KeyboardInterrupt, EOFError):
            print("\n\n  Program ditutup.\n")
            break


# =====================================================================
# CLI ENTRY POINT
# =====================================================================
def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="YouTube Auto-Clipper CLI & Terminal Dashboard (Hybrid Smart Clipper).",
        formatter_class=argparse.RawTextHelpFormatter,
        epilog=(
            "Contoh penggunaan:\n"
            "  1. Membuka Dashboard Interaktif:\n"
            "     python3 auto_clip.py\n\n"
            "  2. Memotong 1 link (Hybrid Mode, 4 klip @ 45 detik):\n"
            '     python3 auto_clip.py "https://www.youtube.com/watch?v=xxxx" -n 4 -d 45\n\n'
            "  3. Memotong dengan layout Gaming Split-Screen 9:16 (Auto Face-Check):\n"
            '     python3 auto_clip.py "https://youtu.be/xxxx" -n 4 -d 45 --aspect 9:16-split\n'
        ),
    )
    parser.add_argument(
        "urls",
        nargs="*",
        help="Satu atau beberapa link YouTube (kosongkan untuk membuka Dashboard Interaktif)",
    )
    parser.add_argument(
        "-n",
        "--clips",
        type=int,
        default=4,
        help="Jumlah klip yang dihasilkan per video (default: 4)",
    )
    parser.add_argument(
        "-d",
        "--duration",
        type=int,
        default=45,
        help="Durasi setiap klip dalam satuan detik (default: 45)",
    )
    parser.add_argument(
        "--aspect",
        choices=["16:9", "9:16", "9:16-blur", "9:16-split"],
        default="16:9",
        help="Tata letak video: 16:9, 9:16, 9:16-blur, atau 9:16-split (default: 16:9)",
    )
    parser.add_argument(
        "--mode",
        choices=["hybrid", "heatmap", "even"],
        default="hybrid",
        help="Mode pemilihan momen: hybrid, heatmap, atau even (default: hybrid)",
    )
    parser.add_argument(
        "--subs",
        action="store_true",
        help="Aktifkan Auto-Subtitle (burn-in transkrip ke dalam video)",
    )
    parser.add_argument(
        "--facecam",
        choices=["auto", "top-left", "top-right", "mid-right", "bottom-left", "bottom-right"],
        default="auto",
        help="Mode deteksi posisi facecam untuk 9:16-split (default: auto)",
    )
    parser.add_argument(
        "--pre-roll",
        type=int,
        default=10,
        help="Detik mundur sebelum titik puncak untuk konteks (default: 10)",
    )
    parser.add_argument(
        "--min-gap",
        type=int,
        default=15,
        help="Jarak minimal antar klip dalam detik (default: 15)",
    )
    parser.add_argument(
        "-o",
        "--output-dir",
        default=".",
        help="Direktori induk penyimpanan subfolder video (default: .)",
    )
    parser.add_argument(
        "-i",
        "--interactive",
        action="store_true",
        help="Buka menu Dashboard Interaktif",
    )
    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()

    raw_urls: List[str] = []
    duration_override = args.duration
    for item in args.urls:
        if item.isdigit() and len(raw_urls) == 1 and args.duration == 45:
            duration_override = int(item)
        else:
            raw_urls.extend(parse_url_inputs(item))

    config = ClipConfig(
        total_clips=max(1, args.clips),
        clip_duration=max(5, duration_override),
        layout=args.aspect,
        detection_mode=args.mode,
        auto_subtitle=args.subs,
        facecam_corner=args.facecam,
        pre_roll=max(0, args.pre_roll),
        min_gap=max(0, args.min_gap),
        base_output_dir=args.output_dir,
    )

    if args.interactive or not raw_urls:
        run_interactive_dashboard(config)
    else:
        process_batch_videos(raw_urls, config)


if __name__ == "__main__":
    main()
