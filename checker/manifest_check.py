# Copyright (c) 2026 Tom Cully. MIT License; see LICENSE.
"""The rules of section 3.6 of the specification, levels 1 and 2.

Nothing here touches a disk, a network or a terminal. Files are reached through
the Files port, which check.py implements for a real disk.
"""

from dataclasses import dataclass, field
from typing import Optional, Protocol

from jsonschema import Draft202012Validator
from jsonschema.exceptions import best_match
from ruamel.yaml import YAML
from ruamel.yaml.error import MarkedYAMLError, YAMLError
from ruamel.yaml.events import AliasEvent, DocumentStartEvent
from ruamel.yaml.nodes import MappingNode, SequenceNode

FILE_NAME = "LLMS.yaml"
MAXIMUM_BYTES = 1_000_000

SCHEMA = "schema"
MANIFEST = "manifest"
# Worth a look, and no reason for a manifest to fail.
NOTE = "note"

_TAG = "tag:yaml.org,2002:"


class Files(Protocol):
    """The files the checker reads."""

    def read(self, path: str) -> bytes:
        """The contents of a file, or OSError."""

    def kind(self, manifest: str, path: str) -> Optional[str]:
        """What a path in a manifest names: "file", "directory" or None.

        The path is relative to the manifest's directory. It is matched with
        its exact capitalisation, whatever the disk would accept.
        """


@dataclass(frozen=True)
class History(Protocol):
    """What version control knows of a repository's files."""

    def changed_after(self, manifest: str, path: str) -> Optional[bool]:
        """Whether a path changed after the manifest last did, in a later
        commit or an uncommitted change. False while the manifest itself has
        an uncommitted change. The path is relative to the manifest's
        directory. None when there is no history to ask."""


@dataclass
class Problem:
    line: int
    level: str
    message: str


@dataclass
class Document:
    """A manifest as plain data, with the line each part of it is on."""

    data: object = None
    lines: dict = field(default_factory=dict)
    problems: list = field(default_factory=list)

    def line(self, where: tuple) -> int:
        while where and where not in self.lines:
            where = where[:-1]
        return self.lines.get(where, 1)

    def report(self, line: int, message: str) -> None:
        self.problems.append(Problem(line, MANIFEST, message))


def parse(raw: bytes) -> Document:
    """Read a manifest as plain data, reporting what sections 3.2 to 3.5 forbid.

    The document's data is None when it could not be read as far as its fields.
    """
    document = Document()
    if len(raw) > MAXIMUM_BYTES:
        document.report(1, f"the file is {len(raw)} bytes; the most is {MAXIMUM_BYTES}")
        return document
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError as error:
        line = raw.count(b"\n", 0, error.start) + 1
        document.report(line, "the file is not UTF-8")
        return document

    if not text.lstrip().startswith("#"):
        document.report(1, "the file does not begin with a comment saying what it is")

    try:
        if not _is_plain(text, document):
            return document
        root = YAML(typ="safe", pure=True).compose(text)
    except MarkedYAMLError as error:
        mark = error.problem_mark or error.context_mark
        document.report(mark.line + 1 if mark else 1, f"not valid YAML: {error.problem or error.context}")
        return document
    except YAMLError as error:
        document.report(1, f"not valid YAML: {str(error).splitlines()[0]}")
        return document

    if not isinstance(root, MappingNode):
        document.report(1, "the document is not a mapping")
        return document
    document.data = _construct(root, (), document)
    if next(iter(document.data), None) != "$schema":
        document.report(root.start_mark.line + 1, '"$schema" is not the first key')
    return document


def _is_plain(text: str, document: Document) -> bool:
    """Report tags, anchors and aliases. False if the fields cannot be read."""
    documents = 0
    readable = True
    for event in YAML(typ="safe", pure=True).parse(text):
        line = event.start_mark.line + 1
        if isinstance(event, DocumentStartEvent):
            documents += 1
            if documents == 2:
                document.report(line, "the file holds more than one YAML document")
                readable = False
        elif isinstance(event, AliasEvent):
            document.report(line, f'the alias "*{event.anchor}" is used; write the value out')
            readable = False
        else:
            if getattr(event, "anchor", None):
                document.report(line, f'the anchor "&{event.anchor}" is used')
            if getattr(event, "tag", None):
                document.report(line, f'the tag "{event.tag}" is used')
    return readable


def _construct(node, where: tuple, document: Document):
    document.lines.setdefault(where, node.start_mark.line + 1)
    if isinstance(node, MappingNode):
        result = {}
        for key_node, value_node in node.value:
            line = key_node.start_mark.line + 1
            if isinstance(key_node, (MappingNode, SequenceNode)):
                document.report(line, "a key is not a plain word")
                continue
            key = key_node.value
            if str(key_node.tag) == _TAG + "merge":
                document.report(line, 'the merge key "<<" is used; write the fields out')
                continue
            if key in result:
                document.report(line, f'the key "{key}" is given twice')
                continue
            document.lines[where + (key,)] = line
            result[key] = _construct(value_node, where + (key,), document)
        return result
    if isinstance(node, SequenceNode):
        return [_construct(item, where + (index,), document) for index, item in enumerate(node.value)]
    if str(node.tag) in (_TAG + "null", _TAG + "bool", _TAG + "int", _TAG + "float"):
        return YAML(typ="safe", pure=True).constructor.construct_object(node)
    return node.value


def check_schema(document: Document, schema: dict) -> list:
    """Level 1: the manifest validates against the schema it names."""
    problems = []
    named = document.data.get("$schema")
    if isinstance(named, str) and named != schema["$id"]:
        line = document.line(("$schema",))
        return [Problem(line, SCHEMA, f'"$schema" is {named}; this checker knows {schema["$id"]}')]
    for error in Draft202012Validator(schema).iter_errors(document.data):
        cause = best_match([error])
        where = tuple(cause.absolute_path)
        problems.append(Problem(document.line(where), SCHEMA, f"{_show(where)}: {_explain(cause)}"))
    return problems


def _explain(error) -> str:
    if error.validator == "not":
        return f'"{error.instance}" is not a path inside the repository'
    if error.validator == "pattern":
        return f'"{error.instance}" is not an absolute URL'
    return error.message


def _show(where: tuple) -> str:
    shown = ""
    for part in where:
        shown += f"[{part}]" if isinstance(part, int) else f".{part}" if shown else part
    return shown or "the manifest"


def note_unknown(document: Document, schema: dict) -> list:
    """Fields that the schema does not define, which may be misspelt. They are allowed."""
    notes = []
    for where in _unknown(document.data, (), [schema], schema):
        message = f'{_show(where)}: the schema has no field "{where[-1]}"; is it misspelt?'
        notes.append(Problem(document.line(where), NOTE, message))
    return notes


def _unknown(value, where: tuple, schemas: list, root: dict):
    shapes = [shape for schema in schemas for shape in _shapes(schema, root)]
    if isinstance(value, list):
        items = [shape["items"] for shape in shapes if "items" in shape]
        for index, item in enumerate(value):
            yield from _unknown(item, where + (index,), items, root)
    elif isinstance(value, dict):
        defined = [shape["properties"] for shape in shapes if "properties" in shape]
        for key, item in value.items():
            inner = [properties[key] for properties in defined if key in properties]
            if inner:
                yield from _unknown(item, where + (key,), inner, root)
            elif defined and not str(key).startswith("x-"):
                yield where + (key,)


def _shapes(schema: dict, root: dict):
    """A schema and every other that it applies to the same value."""
    yield schema
    if "$ref" in schema:
        yield from _shapes(root["$defs"][schema["$ref"].rsplit("/", 1)[-1]], root)
    for word in ("allOf", "anyOf", "oneOf"):
        for part in schema.get(word, ()):
            yield from _shapes(part, root)


def check_names(document: Document) -> list:
    """Level 2: names are unique, and a name that refers to an entry matches it."""
    problems = []
    known = {}
    for section in ("interfaces", "standards"):
        names = known[section] = set()
        for where, entry in _entries(document.data, section):
            name = entry.get("name")
            if not isinstance(name, str):
                continue
            if name in names:
                line = document.line(where + ("name",))
                problems.append(Problem(line, MANIFEST, f'two entries under "{section}" are named "{name}"'))
            names.add(name)
    for section, target in (
        ("integration", "interfaces"),
        ("interfaces", "standards"),
        ("components", "interfaces"),
        ("verification", "interfaces"),
    ):
        for where, entry in _entries(document.data, section):
            for at, name in _listed(entry.get(target), where + (target,)):
                if isinstance(name, str) and name not in known[target]:
                    message = f'{_show(at)}: no entry under "{target}" is named "{name}"'
                    problems.append(Problem(document.line(at), MANIFEST, message))
    return problems + _check_providers(document) + _check_carriers(document)


def _check_carriers(document: Document) -> list:
    problems = []
    packages = [entry.get("name") for _, entry in _published(document.data, "packages")]
    for where, entry in _published(document.data, "images"):
        name = entry.get("package")
        if isinstance(name, str) and name not in packages:
            at = where + ("package",)
            message = f'{_show(at)}: no entry under "packages" is named "{name}"'
            problems.append(Problem(document.line(at), MANIFEST, message))
    return problems


def _check_providers(document: Document) -> list:
    problems = []
    dependencies = [entry.get("name") for _, entry in _entries(document.data, "dependencies")]
    for where, entry in _entries(document.data, "interfaces"):
        provider = entry.get("provided_by")
        name = provider.get("project") if isinstance(provider, dict) else None
        if not isinstance(name, str) or dependencies.count(name) == 1:
            continue
        at = where + ("provided_by", "project")
        found = "more than one entry" if name in dependencies else "no entry"
        message = f'{_show(at)}: {found} under "dependencies" is named "{name}"'
        problems.append(Problem(document.line(at), MANIFEST, message))
    return problems


def check_paths(document: Document, files: Files, manifest: str) -> list:
    """Level 2: every path names something that exists."""
    problems = []
    for where, path in _paths(document.data):
        if path.startswith("/") or ".." in path.split("/"):
            continue  # Level 1 reports it, and it is not to be followed.
        found = files.kind(manifest, path)
        if found is None:
            message = f'"{path}" does not exist'
        elif found == "directory" and not path.endswith("/"):
            message = f'"{path}" is a directory, so it ends in "/"'
        elif found == "file" and path.endswith("/"):
            message = f'"{path}" is a file, so it does not end in "/"'
        else:
            continue
        problems.append(Problem(document.line(where), MANIFEST, f"{_show(where)}: {message}"))
    return problems


def check_stale(document: Document, history: History, manifest: str) -> list:
    """Notes: a normative document that changed after the manifest last did."""
    problems = []
    for where, path in _normative(document.data, ()):
        if path.startswith("/") or ".." in path.split("/"):
            continue
        if history.changed_after(manifest, path):
            message = f'{_show(where)}: "{path}" has changed since {FILE_NAME} last did, so check that it still agrees'
            problems.append(Problem(document.line(where), NOTE, message))
    return problems


def _normative(value, where: tuple):
    if isinstance(value, dict):
        path = value.get("path")
        if value.get("authority") == "normative" and isinstance(path, str):
            yield where + ("path",), path
        for key, inner in value.items():
            yield from _normative(inner, where + (key,))
    for at, item in _listed(value, where):
        yield from _normative(item, at)


_REFERENCES = (
    ("integration", "entry_point"),
    ("integration", "documentation"),
    ("integration", "examples"),
    ("interfaces", "specification"),
    ("standards", "references"),
    ("components", "documentation"),
)


def _paths(data: dict):
    for section, name in _REFERENCES:
        for where, entry in _entries(data, section):
            value = entry.get(name)
            listed = value if isinstance(value, list) else None
            if listed is None:
                yield from _target(value, where + (name,))
            for at, item in _listed(listed, where + (name,)):
                yield from _target(item, at)
    for where, entry in _entries(data, "components"):
        at = where + ("path",)
        if isinstance(entry.get("path"), str):
            yield at, entry["path"]
        for item_at, item in _listed(entry.get("path"), at):
            if isinstance(item, str):
                yield item_at, item
    for where, entry in _published(data, "images"):
        yield from _target(entry, where)
    for section in ("documentation", "verification"):
        for at, item in _listed(data.get(section), (section,)):
            yield from _target(item, at)


def _target(reference, where: tuple):
    if isinstance(reference, str) and "://" not in reference:
        yield where, reference
    elif isinstance(reference, dict) and isinstance(reference.get("path"), str):
        yield where + ("path",), reference["path"]


def _listed(value, where: tuple):
    if isinstance(value, list):
        for index, item in enumerate(value):
            yield where + (index,), item


def _entries(data: dict, section: str):
    for where, entry in _listed(data.get(section), (section,)):
        if isinstance(entry, dict):
            yield where, entry


def _published(data: dict, kind: str):
    """The entries of one of the lists under "distribution"."""
    distribution = data.get("distribution")
    if isinstance(distribution, dict):
        for where, entry in _entries(distribution, kind):
            yield ("distribution", *where), entry


class Checker:
    """Checks manifests at levels 1 and 2."""

    def __init__(self, files: Files, history: History, schema: dict):
        self._files = files
        self._history = history
        self._schema = schema

    def check(self, manifest: str, paths: bool = True, stale: bool = False) -> list:
        document = parse(self._files.read(manifest))
        problems = list(document.problems)
        name = manifest.replace("\\", "/").rsplit("/", 1)[-1]
        if name != FILE_NAME:
            problems.append(Problem(1, MANIFEST, f'the file is named "{name}", not "{FILE_NAME}"'))
        if document.data is not None:
            problems += check_schema(document, self._schema)
            if document.data.get("$schema") == self._schema["$id"]:
                problems += note_unknown(document, self._schema)
            problems += check_names(document)
            if paths:
                problems += check_paths(document, self._files, manifest)
            if stale:
                problems += check_stale(document, self._history, manifest)
        return sorted(problems, key=lambda problem: problem.line)
