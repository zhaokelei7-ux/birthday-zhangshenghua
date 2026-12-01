#!/usr/bin/env python3
"""把 audio-src 下的录音批量转写成文字，输出 data/transcripts.json。

用途：补录音后，先把语音转成文字，校对后写回 data/people.json 的 blessing。
依赖：faster-whisper、numpy、imageio-ffmpeg。首次运行会下载 Whisper 模型。
"""

import argparse
import json
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

# 某些 Windows/conda 环境同时加载了多份 OpenMP，需要这个开关才能跑 ctranslate2。
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SRC_EXTS = [".mp3", ".m4a", ".aac", ".wav", ".ogg", ".flac", ".amr"]


def find_source(src_dir, name):
    for ext in SRC_EXTS:
        candidate = src_dir / f"{name}{ext}"
        if candidate.exists():
            return candidate
    return None


def to_float_audio(ffmpeg, source, target):
    command = [
        ffmpeg,
        "-y",
        "-nostdin",
        "-i",
        str(source),
        "-ac",
        "1",
        "-ar",
        "16000",
        "-f",
        "wav",
        str(target),
    ]
    subprocess.run(command, capture_output=True, check=True)
    with wave.open(str(target), "rb") as handle:
        frames = handle.readframes(handle.getnframes())
        rate = handle.getframerate()
    import numpy as np

    audio = np.frombuffer(frames, dtype=np.int16).astype("float32") / 32768.0
    return audio, rate


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=Path(__file__).resolve().parents[1])
    parser.add_argument("--source", default="audio-src")
    parser.add_argument("--output", default="data/transcripts.json")
    parser.add_argument("--model", default="small")
    parser.add_argument("--language", default="zh")
    parser.add_argument(
        "--initial-prompt",
        default="以下是简体中文的生日祝福。寿星叫章圣花，大家称呼她圣花、圣花姐、花姐。",
    )
    args = parser.parse_args()

    import imageio_ffmpeg
    import numpy  # noqa: F401
    import zhconv
    from faster_whisper import WhisperModel

    root = Path(args.root).resolve()
    src_dir = root / args.source
    people = json.loads((root / "data" / "people.json").read_text(encoding="utf-8"))
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()

    print(f"加载 Whisper 模型：{args.model}", flush=True)
    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    results = {}
    missing = []
    work_dir = root / ".superpowers" / "transcribe"
    work_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(dir=work_dir) as tmp:
        for person in people:
            name = person["name"]
            source = find_source(src_dir, name)
            if not source:
                missing.append(name)
                continue

            target = Path(tmp) / f"{name}.wav"
            try:
                audio, rate = to_float_audio(ffmpeg, source, target)
                segments, _info = model.transcribe(
                    audio,
                    language=args.language,
                    beam_size=10,
                    vad_filter=True,
                    condition_on_previous_text=False,
                    initial_prompt=args.initial_prompt or None,
                )
                text = "".join(segment.text for segment in segments).strip()
                text = zhconv.convert(text, "zh-cn")
                text = " ".join(text.split())
                results[name] = {
                    "text": text,
                    "source": source.name,
                    "duration": round(len(audio) / rate, 2),
                }
                print(f"✓ {name}：{text}", flush=True)
            except Exception as error:  # noqa: BLE001
                results[name] = {
                    "text": "",
                    "source": source.name,
                    "error": str(error),
                }
                print(f"✗ {name}：{error}", flush=True)

    output = root / args.output
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(results, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"\n完成：{len(results)}/{len(people)} 段", flush=True)
    if missing:
        print("缺少录音：" + "、".join(missing), flush=True)
    print(f"转写结果：{output}", flush=True)


if __name__ == "__main__":
    main()
