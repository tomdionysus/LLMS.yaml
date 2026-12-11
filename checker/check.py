# Copyright (c) 2026 Tom Cully. MIT License; see LICENSE.
"""Check an LLMS.yaml against the schema and against its repository.

This is levels 1 and 2 of section 3.6 of the specification. It reads files and
nothing else: it opens no URL and runs nothing. It ends with status 0 when every
manifest passes, 1 when one does not, and 2 when a file cannot be read. A note
names something worth a look, and a manifest passes with it.
"""

import argparse
import os
import sys

from ruamel.yaml import YAML

from manifest_check import NOTE, Checker


class DiskFiles:
    """The Files port, for a real disk."""

    def read(self, path):
        with open(path, "rb") as file:
            return file.read()

    def kind(self, manifest, path):
        place = os.path.dirname(os.path.abspath(manifest))
        for part in path.split("/"):
            if part in ("", "."):
                continue
            # A disk that ignores capitals would find what another would not.
            if not os.path.isdir(place) or part not in os.listdir(place):
                return None
            place = os.path.join(place, part)
        if os.path.isdir(place):
            return "directory"
        return "file" if os.path.isfile(place) else None


def run(checker, manifests, paths, write):
    status = 0
    for manifest in manifests:
        try:
            problems = checker.check(manifest, paths)
        except OSError as error:
            write(f"{manifest}: cannot be read: {error.strerror}")
            status = 2
            continue
        for problem in problems:
            write(f"{manifest}:{problem.line}: {problem.level}: {problem.message}")
        if any(problem.level != NOTE for problem in problems):
            status = max(status, 1)
        else:
            write(f"{manifest}: passes" + ("" if paths else ", paths not checked"))
    return status


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    parser = argparse.ArgumentParser(description="Check an LLMS.yaml against the schema and its repository.")
    parser.add_argument("manifests", nargs="*", default=["LLMS.yaml"], metavar="LLMS.yaml")
    parser.add_argument("--schema", default=os.path.join(here, "..", "schema", "v1.yaml"), help="the schema file")
    parser.add_argument(
        "--skip-paths", action="store_true", help="do not look for the paths, for a manifest outside its repository"
    )
    arguments = parser.parse_args()

    files = DiskFiles()
    try:
        schema = YAML(typ="safe", pure=True).load(files.read(arguments.schema))
    except OSError as error:
        print(f"{arguments.schema}: cannot be read: {error.strerror}")
        return 2
    return run(Checker(files, schema), arguments.manifests, not arguments.skip_paths, print)


if __name__ == "__main__":
    sys.exit(main())
