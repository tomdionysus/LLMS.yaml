# Contributing to LLMS.yaml

This repository is the home of the LLMS.yaml convention: the specification,
the schema, the examples and a checker. A change here changes what every
manifest means, so the rules are few and strict.

## Read first

- [`docs/specification.md`](docs/specification.md) is the normative text.
- [`docs/rationale.md`](docs/rationale.md) gives the reasons behind it. A
  proposal is weighed against those reasons, so say which of them it serves.
- The [README](README.md) introduces the convention and stays short. The guides
  are in `docs/`: [agents](docs/agents.md), [writing](docs/writing.md),
  [checking](docs/checking.md) and [reading](docs/reading.md). A change to the
  format changes those it touches, and [`PROMPT.md`](PROMPT.md).
- `TODO/ACTIVE.md` is the plan and the list of decisions already taken.

## The tests a change must pass

1. **The reading test.** An engineer who has never seen the convention reads
   the changed example and understands it. A field that needs explaining
   outside its own description is not ready.
2. **The index test.** The change adds a pointer to authoritative material, or
   a fact that has no better home. It does not make a manifest restate its
   documentation, and it is worth what it adds to every reader's context.
3. **The description test.** Nothing added can be read as an instruction to
   the reader. The one command a manifest holds, `check`, is a fact about how
   the project checks itself, and section 4.1 forbids running it on reading.
4. **The open test.** Nothing added makes a reader reject what it does not
   recognise. A word is always freeform: a new list of values
   is a list of Well Known values.

## What moves together

The specification, the schema and the examples say the same thing. A change to
one is a change to all three, in one commit:

- a field added to `schema/v1.yaml` has a description there, a row in the
  specification, and a use in `examples/flint/LLMS.yaml`; the
  examples in the README and the guides are kept valid;
- every manifest in the repository, the root `LLMS.yaml` included, validates
  against the schema:

  ```
  check-jsonschema --check-metaschema schema/v1.yaml
  python checker/check.py LLMS.yaml
  python checker/check.py --skip-paths examples/*/LLMS.yaml
  ```

  The examples are fictional, so their paths name nothing;

- a rule added to section 3.6 of the specification is added to `checker/`,
  with a test, and `python -m unittest discover -s checker` passes;
- `PROMPT.md` still describes the sections and the rules correctly.

The example projects are fictional and stay so. A manifest for a real project
belongs in that project's repository.

## Versions

The schema's version is in its file name and its URL. Until version 1 is
published it may change freely. After that, a published version gains only
optional fields and Well Known values, and any other change is a new file,
`schema/v2.yaml`, with its own specification.

## Style

- Plain prose, in British spelling. No emoji anywhere.
- `docs/` states what is true now: no history, no plans, no dates and no
  names. Plans and decisions live in `TODO/`.
- YAML is indented two spaces. Markdown is wrapped at 80 columns, tables
  excepted.
- Well Known values are lower case with hyphens. Field names are lower case with
  underscores.

## Branches, commits and tags

- `main` is the last stable state and is reached only by merging `develop`.
  The schema's URL serves the copy on `main`
  (`.github/workflows/pages.yml` deploys it), so `main` moves only at a
  release.
  Work happens on `develop`, or on `feature/<short-name>` branched from it.
- Commit subjects are short imperative prose, under 72 characters, with a body
  saying why when that is not obvious. Unrelated changes are separate commits.
- Tags are exactly `x.y.z`, annotated, with no prefix, cut from `main`. The
  major number is the schema version: releases are `0.y.z` while version 1 is
  a draft, and `1.0.0` is the release that publishes it.
