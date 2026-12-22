#!/usr/bin/env python3
"""Transcribe a voice file with faster-whisper and emit word-level timestamps as JSON + SRT."""

import argparse
import json
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Transcribe voice audio for video-essay-studio.")
    parser.add_argument("--input", required=True, help="Audio or video file to transcribe")
    parser.add_argument("--output", required=True, help="Output transcript JSON")
    parser.add_argument("--model", default="small", help="faster-whisper model name or local model path")
    parser.add_argument("--language", default="zh", help="Language code, e.g. zh or en")
    parser.add_argument("--device", default="cpu", help="cpu or cuda")
    parser.add_argument("--compute-type", default="int8", help="int8, float16, float32")
    parser.add_argument("--deps-dir", help="Optional directory added to sys.path")
    parser.add_argument("--model-dir", help="Directory for downloaded model cache")
    return parser.parse_args()


def srt_timestamp(seconds: float) -> str:
    milliseconds = int(round(seconds * 1000))
    hours, milliseconds = divmod(milliseconds, 3_600_000)
    minutes, milliseconds = divmod(milliseconds, 60_000)
    secs, milliseconds = divmod(milliseconds, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{milliseconds:03d}"


def load_pcm_audio(input_path: Path) -> tuple[list[float], int]:
    """Decode audio through ffmpeg to 16k mono WAV, then read it using wave (avoids decoder drift)."""
    import numpy as np

    command = [
        os.environ.get("ESSAY_FFMPEG", "ffmpeg"),
        "-v", "error", "-y", "-i", str(input_path),
        "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", "-f", "wav", "pipe:1",
    ]
    completed = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if completed.returncode != 0:
        detail = completed.stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"ffmpeg failed to decode audio: {detail}")
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(completed.stdout)
        temp_path = tmp.name
    try:
        with wave.open(temp_path, "rb") as wav:
            rate = wav.getframerate()
            channels = wav.getnchannels()
            width = wav.getsampwidth()
            raw = wav.readframes(wav.getnframes())
        if channels != 1 or width != 2:
            raise RuntimeError("Decoded audio is not 16-bit mono WAV.")
        samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        return samples, rate
    finally:
        try:
            os.unlink(temp_path)
        except OSError:
            pass


def main() -> int:
    args = parse_args()
    if args.deps_dir:
        sys.path.insert(0, str(Path(args.deps_dir).resolve()))

    try:
        import faster_whisper  # noqa: F401
        from faster_whisper import WhisperModel
    except Exception as exc:  # pragma: no cover - depends on local environment
        print(
            "faster-whisper is not available. Install it with `pip install faster-whisper`, "
            "or point --deps-dir/ESSAY_PYDEPS to an existing dependency directory.\n"
            f"Import error: {exc}",
            file=sys.stderr,
        )
        return 2

    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    if not input_path.exists():
        print(f"Input not found: {input_path}", file=sys.stderr)
        return 1

    print(f"Decoding audio: {input_path}", flush=True)
    samples, rate = load_pcm_audio(input_path)
    duration = len(samples) / rate
    print(f"Audio duration: {duration:.2f}s. Loading model: {args.model}", flush=True)

    model_dir = Path(args.model_dir).resolve() if args.model_dir else output_path.parent / "models"
    model_dir.mkdir(parents=True, exist_ok=True)
    model = WhisperModel(
        args.model,
        device=args.device,
        compute_type=args.compute_type,
        download_root=str(model_dir),
        cpu_threads=os.cpu_count() or 4,
    )

    segments_iter, info = model.transcribe(
        samples,
        language=args.language,
        beam_size=5,
        vad_filter=True,
        condition_on_previous_text=True,
        word_timestamps=True,
    )

    rows = []
    text_parts = []
    srt_lines = []
    for index, segment in enumerate(segments_iter, 1):
        text = segment.text.strip()
        text_parts.append(text)
        words = []
        for word in (segment.words or []):
            token = getattr(word, "word", "") or getattr(word, "text", "")
            start = getattr(word, "start", None)
            end = getattr(word, "end", None)
            if start is None or end is None:
                continue
            words.append({
                "word": token,
                "start": round(float(start), 3),
                "end": round(float(end), 3),
                "probability": round(float(getattr(word, "probability", 0.0) or 0.0), 4),
            })
        row = {
            "id": index,
            "start": round(float(segment.start), 3),
            "end": round(float(segment.end), 3),
            "text": text,
            "words": words,
        }
        rows.append(row)
        srt_lines.append(f"{index}\n{srt_timestamp(row['start'])} --> {srt_timestamp(row['end'])}\n{text}\n")
        if index == 1 or index % 20 == 0:
            print(f"  segment {index} @ {row['start']:.2f}-{row['end']:.2f}s", flush=True)

    payload = {
        "schemaVersion": 1,
        "source": str(input_path),
        "model": args.model,
        "language": getattr(info, "language", args.language),
        "duration": round(float(getattr(info, "duration", duration) or duration), 3),
        "text": "".join(text_parts),
        "segments": rows,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    srt_path = output_path.with_suffix(".srt")
    srt_path.write_text("\n".join(srt_lines), encoding="utf-8")
    print(f"Transcript written: {output_path}", flush=True)
    print(f"SRT written: {srt_path}", flush=True)
    print(f"Segments: {len(rows)}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
