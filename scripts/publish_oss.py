"""Publish a built Wiki to OSS, using one private cache shared by main builds."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time


DESTINATION = "oss://xiebo-pro/"
CACHE_KEY = ".deploy/site-sha256-v1.json"
JOBS = 16


def build_manifest(root):
    files = {}
    for path in sorted(root.rglob("*")):
        name = path.relative_to(root).as_posix()
        if path.is_symlink() or name == ".deploy":
            raise ValueError(f"Unexpected build path: {name}")
        if path.is_file():
            files[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    if "index.html" not in files:
        raise ValueError("Missing build/index.html")
    return files


def read_cache(path):
    result = subprocess.run(
        ["ossutil64", "cp", "-f", DESTINATION + CACHE_KEY, str(path)],
        capture_output=True, text=True,
    )
    if result.returncode:
        if not re.search(r"NoSuchKey|\b404\b|does not exist", result.stdout + result.stderr, re.I):
            raise RuntimeError(f"OSS cache download failed: {result.stderr or result.stdout}")
        print("No OSS manifest yet; publishing all files.")
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict) and all(
            isinstance(value, str) and re.fullmatch("[0-9a-f]{64}", value)
            for value in data.values()
        ):
            print(f"Loaded {len(data)} cached file hashes.")
            return data
    except (ValueError, FileNotFoundError):
        pass
    print("::warning::Invalid OSS manifest; publishing all files.")
    return {}


def write_cache(path, files):
    path.write_text(json.dumps(files, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    subprocess.run(
        ["ossutil64", "cp", "-f", "--acl", "private", str(path), DESTINATION + CACHE_KEY],
        check=True,
    )


def stage_for(name):
    if name == "index.html":
        return "homepage"
    if name.lower().endswith((".html", ".htm")):
        return "pages"
    return "assets"


def publish(root, full=False):
    start = time.monotonic()
    current = build_manifest(root)
    with tempfile.TemporaryDirectory(prefix="wiki-oss-") as tmp:
        cache = Path(tmp) / "manifest.json"
        previous = {} if full else read_cache(cache)
        unchanged = {k: v for k, v in current.items() if previous.get(k) == v}
        stages = {"assets": [], "pages": [], "homepage": []}
        for name in current.keys() - unchanged.keys():
            stages[stage_for(name)].append(name)

        changed = len(current) - len(unchanged)
        size = sum((root / name).stat().st_size for names in stages.values() for name in names)
        plan = f"{changed}/{len(current)} files to upload ({size:,} bytes), {len(unchanged)} unchanged"
        print(f"OSS plan: {plan}; jobs={JOBS}")
        report = [f"### OSS deployment\n\n{plan}\n"]
        if changed:
            # Invalidate all pending keys before the first PUT. Even a cancelled
            # run followed by a rollback must re-upload any partially changed files.
            write_cache(cache, unchanged)
        for stage, names in stages.items():
            if not names:
                continue
            started = time.monotonic()
            folder = Path(tmp) / stage
            for name in names:
                target = folder / name
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(root / name, target)
            print(f"Uploading {stage}: {len(names)} files")
            subprocess.run([
                "ossutil64", "cp", "-r", "-f", "-j", str(JOBS), "--disable-dir-object",
                str(folder) + "/", DESTINATION,
            ], check=True)
            result = f"{stage}: {len(names)} files in {time.monotonic() - started:.1f}s"
            print(result)
            report.append("- " + result)

        # Forget retired names, but leave old objects for cached pages and links.
        if current != previous:
            write_cache(cache, current)
        elapsed = f"OSS deployment completed in {time.monotonic() - start:.1f}s"
        print(elapsed)
        if os.getenv("GITHUB_STEP_SUMMARY"):
            with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
                print("\n".join(report), elapsed, sep="\n\n", file=summary)


if __name__ == "__main__":
    publish(Path("build"), full=os.getenv("FULL_UPLOAD") == "true")
