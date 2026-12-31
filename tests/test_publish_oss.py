"""Offline deployment tests. Only the OSS process is replaced."""
import contextlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from scripts import publish_oss as deploy


class PublishTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.files = {
            "index.html": b"home", "garden/index.html": b"garden",
            "assets/a.js": b"abc", "weekly/中文 文章/data.json": b"{}",
        }
        for name, content in self.files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
        self.remote = {}
        self.cache = None
        self.uploads = []
        self.fail = None

    def cli(self, args, **kwargs):
        self.assertEqual(args[:2], ["ossutil64", "cp"])
        self.assertIn("-f", args)
        self.assertNotIn("-u", args)
        source, target = args[-2:]
        cache_key = deploy.DESTINATION + deploy.CACHE_KEY
        if source == cache_key:
            if self.cache is None:
                return subprocess.CompletedProcess(args, 1, "", "Error: NoSuchKey")
            Path(target).write_bytes(self.cache)
            return subprocess.CompletedProcess(args, 0)
        self.assertTrue(kwargs["check"])
        if target == cache_key:
            self.assertEqual(args[args.index("--acl") + 1], "private")
            self.cache = Path(source).read_bytes()
            return subprocess.CompletedProcess(args, 0)
        self.assertEqual(target, deploy.DESTINATION)
        self.assertTrue(source.endswith("/"))
        self.assertIn("-r", args)
        self.assertIn("--disable-dir-object", args)
        self.assertEqual(args[args.index("-j") + 1], "16")
        folder = Path(source)
        files = {p.relative_to(folder).as_posix(): p.read_bytes()
                 for p in folder.rglob("*") if p.is_file()}
        self.assertTrue(files)
        self.uploads.append(set(files))
        self.remote.update(files)
        if self.fail in files:
            # The server may already have persisted data before the command failed.
            raise subprocess.CalledProcessError(1, args)
        return subprocess.CompletedProcess(args, 0)

    def publish(self, full=False):
        self.uploads.clear()
        with patch.object(deploy.subprocess, "run", side_effect=self.cli), \
                patch.dict(os.environ, {"GITHUB_STEP_SUMMARY": ""}), \
                contextlib.redirect_stdout(io.StringIO()):
            deploy.publish(self.root, full=full)

    def test_cold_then_warm_then_one_same_length_change(self):
        self.publish()
        self.assertEqual(self.uploads, [
            {"assets/a.js", "weekly/中文 文章/data.json"}, {"garden/index.html"}, {"index.html"},
        ])
        self.assertEqual(self.remote, self.files)
        self.assertEqual(json.loads(self.cache), deploy.build_manifest(self.root))
        for name in self.files:
            os.utime(self.root / name, (1, 1))
        self.publish()
        self.assertEqual(self.uploads, [])
        (self.root / "assets/a.js").write_bytes(b"xyz")
        os.utime(self.root / "assets/a.js", (1, 1))
        self.publish()
        self.assertEqual(self.uploads, [{"assets/a.js"}])
        self.assertEqual(self.remote["assets/a.js"], b"xyz")

    def test_interrupted_upload_blocks_later_stages_and_rollback_repairs_changed_keys(self):
        self.publish()
        for name in ("index.html", "garden/index.html", "assets/a.js"):
            (self.root / name).write_bytes(b"changed")
        self.fail = "assets/a.js"
        with self.assertRaises(subprocess.CalledProcessError):
            self.publish()
        self.assertEqual(self.uploads, [{"assets/a.js"}])
        self.assertEqual(self.remote["garden/index.html"], b"garden")
        self.assertNotIn("assets/a.js", json.loads(self.cache))
        self.fail = "garden/index.html"
        with self.assertRaises(subprocess.CalledProcessError):
            self.publish()
        self.assertEqual(self.remote["index.html"], b"home")
        self.fail = None
        for name, content in self.files.items():
            (self.root / name).write_bytes(content)
        self.publish()
        self.assertEqual(self.remote, self.files)
        self.assertEqual(json.loads(self.cache), deploy.build_manifest(self.root))

    def test_invalid_cache_and_manual_repair(self):
        self.cache = b'{"broken": 2}'
        self.publish()
        self.assertEqual(self.remote, self.files)
        self.remote.clear()
        self.publish(full=True)
        self.assertEqual(self.remote, self.files)

    def test_retire_then_reintroduce_without_deleting_remote_objects(self):
        self.publish()
        path = self.root / "assets/a.js"
        path.unlink()
        self.publish()
        self.assertNotIn("assets/a.js", json.loads(self.cache))
        self.assertEqual(self.uploads, [])
        self.assertEqual(self.remote, self.files)
        path.write_bytes(b"abc")
        self.publish()
        self.assertEqual(self.uploads, [{"assets/a.js"}])

    def test_missing_homepage_symlinks_and_reserved_directory_stop_before_upload(self):
        (self.root / "index.html").unlink()
        with self.assertRaises(ValueError):
            self.publish()
        (self.root / "index.html").symlink_to("assets/a.js")
        with self.assertRaises(ValueError):
            self.publish()
        (self.root / "index.html").unlink()
        (self.root / "index.html").write_bytes(b"home")
        (self.root / ".deploy").mkdir()
        with self.assertRaises(ValueError):
            self.publish()
        self.assertIsNone(self.cache)
        self.assertFalse(self.uploads)
