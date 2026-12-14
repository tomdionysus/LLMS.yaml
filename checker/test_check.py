# Copyright (c) 2026 Tom Cully. MIT License; see LICENSE.
"""Run with: python -m unittest discover -s checker"""

import ast
import os
import subprocess
import tempfile
import unittest

from ruamel.yaml import YAML

import check
from manifest_check import MAXIMUM_BYTES, Checker

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

GOOD = """\
# LLMS.yaml: a map of this project.
$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml
project:
  name: Pebble
  description: A store.
  checked_against: "0.5.2"
integration:
  - kind: protocol
    description: Talk to a node.
    interfaces: [Wire]
    entry_point: docs/wire.md
    examples: [examples/, https://example.org/more]
interfaces:
  - name: Wire
    specification:
      path: docs/wire.md
    standards: [TLS 1.3]
standards:
  - name: TLS 1.3
    url: https://www.rfc-editor.org/rfc/rfc8446
components:
  - name: Documents
    description: The documents.
    path: docs/
    interfaces: [Wire]
documentation:
  - docs/wire.md
"""


class FakeFiles:
    def __init__(self, manifest):
        self._manifest = manifest
        self._kinds = {"docs/": "directory", "docs/wire.md": "file", "examples/": "directory"}
        self.asked = []

    def read(self, path):
        return self._manifest

    def kind(self, manifest, path):
        self.asked.append(path)
        return self._kinds.get(path) or self._kinds.get(path + "/") or self._kinds.get(path.rstrip("/"))


class FakeHistory:
    def __init__(self, changed=()):
        self._changed = set(changed)
        self.asked = []

    def changed_after(self, manifest, path):
        self.asked.append(path)
        return path in self._changed


def load_schema():
    with open(os.path.join(ROOT, "schema", "v1.yaml"), "rb") as file:
        return YAML(typ="safe", pure=True).load(file.read())


class Rules(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = load_schema()

    def problems(self, manifest, name="LLMS.yaml", paths=True, stale=False, changed=()):
        raw = manifest if isinstance(manifest, bytes) else manifest.encode()
        found = Checker(FakeFiles(raw), FakeHistory(changed), self.schema).check(name, paths, stale)
        return [(problem.line, problem.level, problem.message) for problem in found]

    def altered(self, old, new):
        self.assertEqual(GOOD.count(old), 1, old)
        return GOOD.replace(old, new)

    def only(self, manifest, line, level, text, **options):
        found = self.problems(manifest, **options)
        self.assertEqual(len(found), 1, found)
        self.assertEqual(found[0][:2], (line, level), found)
        self.assertIn(text, found[0][2])

    def test_a_good_manifest_passes(self):
        self.assertEqual(self.problems(GOOD), [])

    def test_unknown_fields_and_words_pass(self):
        self.assertEqual(self.problems(GOOD + "x-own: {since: 2026-01-01}\n"), [])
        self.assertEqual(self.problems(self.altered("kind: protocol", "kind: telepathy")), [])

    def test_unknown_fields_are_noted(self):
        self.only(GOOD + "extra: {more: [1, true]}\n", 28, "note", '"extra"')
        self.only(self.altered("  name: Pebble", "  name: Pebble\n  licence: MIT"), 5, "note", "project.licence")
        self.only(self.altered("  name: Pebble", "  name: Pebble\n  x-licence: {a: 1}")+"x-a: 1\nb: 1\n", 30, "note", '"b"')
        self.only(self.altered("      path: docs/wire.md", "      path: docs/wire.md\n      page: 4"), 17, "note", "specification.page")
        self.only(self.altered("  - docs/wire.md", "  - path: docs/wire.md\n    knd: guide"), 28, "note", "documentation[0].knd")
        found = self.problems(self.altered("schema/v1.yaml", "schema/v9.yaml") + "extra: 1\n")
        self.assertEqual([level for _, level, _ in found], ["schema"])

    def test_file_name(self):
        self.only(GOOD, 1, "manifest", "named", name="some/llms.yaml")

    def test_opening_comment(self):
        self.only(GOOD.split("\n", 1)[1], 1, "manifest", "comment")

    def test_schema_line_is_first(self):
        lines = GOOD.splitlines(keepends=True)
        self.only("".join([lines[0], *lines[2:], lines[1]]), 2, "manifest", "first key")

    def test_size(self):
        comment = "# " + "a" * MAXIMUM_BYTES + "\n"
        self.only(comment + GOOD, 1, "manifest", "bytes")
        room = MAXIMUM_BYTES - len(GOOD) - 3
        self.assertEqual(self.problems("# " + "a" * room + "\n" + GOOD), [])

    def test_encoding(self):
        self.only(GOOD.replace("A store", "A café").encode("latin-1"), 5, "manifest", "UTF-8")

    def test_broken_yaml(self):
        self.only("# a\nproject: [\n", 3, "manifest", "not valid YAML")

    def test_root_is_a_mapping(self):
        self.only("# a\n- one\n", 1, "manifest", "not a mapping")
        self.only("# only a comment\n", 1, "manifest", "not a mapping")

    def test_one_document(self):
        self.only(GOOD + "---\na: b\n", 28, "manifest", "more than one")

    def test_anchor_alias_tag_and_merge_key(self):
        self.only(self.altered("name: Pebble", "name: &n Pebble"), 4, "manifest", "&n")
        self.only(self.altered("name: Pebble", "name: !!str Pebble"), 4, "manifest", "tag")
        self.only(self.altered("  name: Pebble", "  name: Pebble\n  <<: {a: b}"), 5, "manifest", "merge")
        found = self.problems(self.altered("A store.", "&d A store.").replace("The documents.", "*d"))
        self.assertTrue(any("*d" in message for _, _, message in found), found)

    def test_key_twice(self):
        self.only(self.altered("  name: Pebble", "  name: Pebble\n  name: Other"), 5, "manifest", "twice")

    def test_schema_problems_carry_their_line(self):
        self.only(self.altered('checked_against: "0.5.2"', "checked_against: 0.5"), 6, "schema", "0.5")
        self.only(self.altered('checked_against: "0.5.2"', "version: 0.5"), 6, "schema", "0.5")
        self.only(self.altered("  description: A store.\n", ""), 3, "schema", "description")
        self.only(self.altered("url: https://www", "url: www"), 20, "schema", "absolute URL")

    def test_unknown_schema(self):
        self.only(self.altered("schema/v1.yaml", "schema/v9.yaml"), 2, "schema", "v9")

    def test_names_that_match_nothing(self):
        self.only(self.altered("standards: [TLS 1.3]", "standards: [TLS 1.2]"), 17, "manifest", "TLS 1.2")
        found = self.problems(self.altered("- name: Wire", "- name: wire"))
        self.assertEqual([line for line, _, _ in found], [10, 25])

    def test_evidence_names_interfaces(self):
        evidence = "verification:\n  - title: Wire contract\n    path: docs/wire.md\n    kind: contract\n"
        evidence += "    obligations: [W-1]\n    tools: [TLC]\n    check: make contracts\n    interfaces: [{}]\n"
        self.assertEqual(self.problems(GOOD + evidence.format("Wire")), [])
        self.only(GOOD + evidence.format("Wires"), 35, "manifest", 'no entry under "interfaces" is named "Wires"')
        self.only(GOOD + evidence.replace("make contracts", '""').format("Wire"), 34, "schema", "check")

    def test_technology(self):
        technology = "  technology:\n    languages: [C++20]\n    platforms: [linux/arm64, plan9]\n    build: [CMake]\n"
        self.assertEqual(self.problems(self.altered("  description: A store.\n", "  description: A store.\n" + technology)), [])
        self.only(self.altered("  description: A store.\n", "  description: A store.\n  technology: [C]\n"), 6, "schema", "technology")

    def test_stale_documents_are_noted(self):
        normative = self.altered("      path: docs/wire.md\n", "      path: docs/wire.md\n      authority: normative\n")
        self.assertEqual(self.problems(normative, changed=["docs/wire.md"]), [])
        self.only(normative, 16, "note", "has changed since", stale=True, changed=["docs/wire.md"])
        self.assertEqual(self.problems(normative, stale=True), [])
        self.assertEqual(self.problems(GOOD, stale=True, changed=["docs/wire.md"]), [])

    def test_name_twice(self):
        extra = "standards:\n  - name: TLS 1.3\n    url: https://example.org/\n"
        self.only(self.altered("standards:\n", extra), 21, "manifest", "two entries")

    def test_provider_is_one_dependency(self):
        used = "    provided_by: {project: Slate, interface: Sign-on}\n    standards: [TLS 1.3]"
        manifest = self.altered("    standards: [TLS 1.3]", used)
        self.only(manifest, 17, "manifest", "no entry")
        self.assertEqual(self.problems(manifest + "dependencies:\n  - name: Slate\n"), [])
        self.only(manifest + "dependencies:\n  - name: Slate\n  - name: Slate\n", 17, "manifest", "more than one")
        self.only(self.altered("    standards: [TLS 1.3]", "    provided_by: {interface: A}"), 17, "schema", "project")

    def test_paths(self):
        self.only(self.altered("  - docs/wire.md", "  - docs/lost.md"), 27, "manifest", "does not exist")
        self.only(self.altered("path: docs/\n", "path: docs\n"), 24, "manifest", "is a directory")
        self.only(self.altered("  - docs/wire.md", "  - docs/wire.md/"), 27, "manifest", "is a file")
        lost = self.altered("  - docs/wire.md", "  - docs/lost.md")
        self.assertEqual(self.problems(lost, paths=False), [])

    def test_a_component_in_several_directories(self):
        self.assertEqual(self.problems(self.altered("path: docs/\n", "path: [docs/, examples/]\n")), [])
        listed = "path:\n      - docs/\n      - {}\n"
        self.only(self.altered("path: docs/\n", listed.format("lost/")), 26, "manifest", "does not exist")
        self.only(self.altered("path: docs/\n", listed.format("examples")), 26, "manifest", "is a directory")
        self.only(self.altered("path: docs/\n", listed.format("../secret/")), 26, "schema", "inside the repository")
        self.only(self.altered("path: docs/\n", "path: ../secret/\n"), 24, "schema", "inside the repository")
        self.only(self.altered("path: docs/\n", "path: []\n"), 24, "schema", "path")

    def test_images(self):
        start = "distribution:\n  packages: [{name: pebble}]\n  images:\n    - name: pebble-pi5\n      targets: [Pi 5]\n"
        self.assertEqual(self.problems(GOOD + start + "      package: pebble\n      path: docs/wire.md\n"), [])
        self.only(GOOD + start + "      package: flint\n", 33, "manifest", 'under "packages" is named "flint"')
        self.only(GOOD + start + "      path: docs/lost.rbf\n", 33, "manifest", "does not exist")
        self.only(GOOD + start + "      path: ../lost.rbf\n", 33, "schema", "inside the repository")
        self.only(GOOD + "distribution:\n  images: [{targets: [Pi 5]}]\n", 29, "schema", "name")
        self.only(GOOD + "distribution: 5\n", 28, "schema", "distribution")

    def test_a_path_out_of_the_repository_is_not_followed(self):
        files = FakeFiles(self.altered("  - docs/wire.md", "  - ../secret").encode())
        found = Checker(files, FakeHistory(), self.schema).check("LLMS.yaml")
        self.assertEqual([problem.level for problem in found], ["schema"])
        self.assertNotIn("../secret", files.asked)

    def test_malformed_sections_do_not_stop_it(self):
        found = self.problems(self.altered("documentation:\n  - docs/wire.md", "documentation: 5\nverification: [3]"))
        self.assertTrue(found)
        self.assertEqual({level for _, level, _ in found}, {"schema"})


class Disk(unittest.TestCase):
    def test_kind_matches_capitals_exactly(self):
        with tempfile.TemporaryDirectory() as place:
            os.mkdir(os.path.join(place, "docs"))
            with open(os.path.join(place, "docs", "Wire.md"), "w"):
                pass
            manifest = os.path.join(place, "LLMS.yaml")
            kind = lambda path: check.DiskFiles().kind(manifest, path)
            self.assertEqual(kind("docs/"), "directory")
            self.assertEqual(kind("./docs/Wire.md"), "file")
            self.assertIsNone(kind("docs/wire.md"))
            self.assertIsNone(kind("docs/Wire.md/more"))

    def test_git_history(self):
        with tempfile.TemporaryDirectory() as place:
            def git(*arguments):
                identity = ("-c", "user.name=Test", "-c", "user.email=test@example.org")
                subprocess.run(("git", *identity, *arguments), cwd=place, check=True, capture_output=True)

            def write(name, text):
                with open(os.path.join(place, name), "w") as file:
                    file.write(text)

            manifest = os.path.join(place, "LLMS.yaml")
            changed = lambda: check.GitHistory().changed_after(manifest, "wire.md")
            write("LLMS.yaml", "a")
            write("wire.md", "a")
            git("init", "-q")
            self.assertFalse(changed())
            git("add", ".")
            git("commit", "-q", "-m", "one")
            self.assertFalse(changed())
            write("wire.md", "b")
            self.assertTrue(changed())
            git("commit", "-q", "-am", "two")
            self.assertTrue(changed())
            write("LLMS.yaml", "b")
            self.assertFalse(changed())
            git("commit", "-q", "-am", "three")
            self.assertFalse(changed())


class Repository(unittest.TestCase):
    """This repository's own manifests pass."""

    def check(self, manifests, paths):
        lines = []
        status = check.run(Checker(check.DiskFiles(), check.GitHistory(), load_schema()), manifests, paths, lines.append)
        self.assertEqual(status, 0, lines)
        self.assertEqual(len(lines), len(manifests), lines)

    def test_root(self):
        self.check([os.path.join(ROOT, "LLMS.yaml")], True)

    def test_examples(self):
        examples = os.path.join(ROOT, "examples")
        self.check([os.path.join(examples, name, "LLMS.yaml") for name in sorted(os.listdir(examples))], False)

    def test_status(self):
        lines = []
        files = check.DiskFiles()
        checker = Checker(files, check.GitHistory(), load_schema())
        self.assertEqual(check.run(checker, [os.path.join(ROOT, "none.yaml")], True, lines.append), 2)
        noted = check.run(Checker(FakeFiles((GOOD + "extra: 1\n").encode()), FakeHistory(), load_schema()), ["LLMS.yaml"], True, lines.append)
        self.assertEqual((noted, lines[-1]), (0, "LLMS.yaml: passes"))
        self.assertIn("note", lines[-2])
        flint = os.path.join(ROOT, "examples", "flint", "LLMS.yaml")
        self.assertEqual(check.run(checker, [flint], True, lines.append), 1)


class InversionOfControl(unittest.TestCase):
    """The rules reach the outside only through what they are handed."""

    def test_rules_name_nothing_outside(self):
        with open(os.path.join(HERE, "manifest_check.py"), encoding="utf-8") as file:
            tree = ast.parse(file.read())
        imported = set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                imported |= {alias.name.split(".")[0] for alias in node.names}
            elif isinstance(node, ast.ImportFrom):
                imported.add(node.module.split(".")[0])
        self.assertEqual(imported, {"dataclasses", "typing", "jsonschema", "ruamel"})
        named = {node.id for node in ast.walk(tree) if isinstance(node, ast.Name)}
        self.assertFalse(named & {"open", "print", "input", "eval", "exec", "__import__", "DiskFiles"})


if __name__ == "__main__":
    unittest.main()
