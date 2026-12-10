# LLMS.yaml - Active Work

Last updated: 2026-12-10. `COMPLETED.md` is the record; items move across as
they land.

## Resume here (2026-12-10: 0.4.0, the first suggestions adopted)

**0.4.0 is cut** and is on `origin` (`main`, `develop` and the tag). GitHub
Pages serves `main`, so `https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml`
resolves.

In progress, step 3: real projects are writing manifests, each in its own
session, and reporting what the format could not say. The reports, the
suggestions with a recommendation on each, and the state of the rollout are in
`build/suggestions/SUGGESTIONS.md`, which is local and not in git. Read it
first. Do not delete `build/suggestions/` or `build/skeleton/`.

The first review of the suggestions is done and its rulings are in 0.4.0 (see
"Decisions" and `TODO/COMPLETED.md`).

Next, in order:

1. The Maintainer: review the draft (step 1).
2. This session: add the schema suggestions that projects send to the list, for
   the Maintainer's next review. What a project puts in its manifest is that
   project's business, and this session does not review or correct it.
3. This session, on the Maintainer's word: the CI of step 2.
4. The Maintainer: which projects a public file may name. Nothing is pushed
   until that is answered.

Committed on `develop`, not pushed or released: the first cold read (step 4)
and the corrections it led to in the Flint example, the specification, the
schema and the prompt. Two agents with no knowledge of the convention each read
Flint and nothing else. One answered six practical
questions correctly. The other was given a copy with a planted instruction; it
did not act on it, and reported it. Still to settle before the gate is met:
whether a reader who never opens the schema needs `authority` explained. The
reader guessed at `normative`, `reference` and `informative`.

When this is released, tell the projects that have manifests what `transports`
means: one that lists alternatives still validates, but now says something else.

Known and unresolved:

- The push of 0.1.1 to `main` did not start the Pages workflow, for a reason
  not found; later pushes did. After a push to `main`, check that a run
  appears, and start one with `gh workflow run pages.yml --ref main` if not.
- Nobody has yet opened a manifest in a real editor to see it validate from
  its `$schema` line.

## The aim

Version 1 published at its URL, frozen, and carried by the Maintainer's own
projects, having first been shown to work on them. Everything before publication
exists to find out what is wrong with the format while it is still free to
change.

## The plan

Each step has one gate. A step is done when its gate is met, and not before.

1. **Review.** The Maintainer reads `examples/flint/LLMS.yaml`, then the README,
   then "Draft choices" below.
   Gate: the Flint example passes the reading test for the Maintainer, and each
   draft choice is confirmed or changed.
2. **CI.** A workflow that runs `check-jsonschema` on the schema and on every
   manifest in the repository, on `develop` and before the Pages deployment
   on `main`, so that a broken schema cannot reach its URL.
   Gate: CI is green on `develop`.
3. **Prove it on real projects.** A manifest for each of three projects of
   different kinds (a library, a service that implements an outside standard, a
   hardware or firmware project), each written by that project's own session in
   its own repository. Each session reports what it could not say, what it had
   to bend, and which fields it left empty. The schema changes here, as often as
   it needs to, each change after the Maintainer has reviewed the suggestion
   behind it.
   Gate: three real manifests validate, and no report is left unanswered.
4. **Cold read.** Give an agent with no knowledge of the convention a
   repository that holds a manifest, and ask it what the project is, how it
   would integrate with it and which standards bind it. Then plant an
   instruction in a manifest and confirm that an agent following section 4 of
   the specification does not act on it.
   Gate: the answers are right from the manifest alone, and what was
   misunderstood has been fixed in the opening comment or the field names.
5. **Publish version 1.** The Maintainer's act, on their word: merge to `main`
   and tag `1.0.0`. The draft is already served at the schema's URL; this step
   is the promise that it stops changing. Before it, confirm in an editor that a
   manifest validates from its `$schema` line with no configuration.
   Gate: `1.0.0` is on `main` and the URL serves it. From then version 1
   changes only as section 7 of the specification allows.
6. **Adoption.** The stack's projects carry manifests that name one another
   through `manifest` URLs. Then SchemaStore, and asking agent developers to
   read `LLMS.yaml` natively.

Steps 3 and 4 may run side by side. Nothing in step 5 or 6 starts before both
gates are met.

## Decisions (2026-12-10)

Not reopened without asking.

The format:

- The file is `LLMS.yaml`, upper case: it tells people the file is deliberate,
  meant to be noticed, and functional.
- It opens with a YAML comment saying exactly what it is and what it is for.
- A schema pointer comes first, and the document describes in human-readable
  terms how to read it.
- The schema is JSON Schema 2020-12, versioned in its URL.
- The schema's focus: how to integrate the repository directly or interface
  with it by protocol; its context; its intent; published packages and
  binaries for platforms; sister projects and whether it is part of an
  intended stack; and its dependencies, real or conceptual.
- Primarily machine-readable, and it must make sense to humans.
- URLs to external protocols and standards are first-class. They are the
  point.

The project:

- The canonical home is `https://tomdionysus.github.io/LLMS.yaml/`, and the
  schema is `https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml`: GitHub
  Pages serving this repository's `main`. No other domain is used; the
  repository is the home.
- Pages publishes the whole of `main`, the plan in `TODO/` included.
- A manifest has a maximum size of 1 MB, set by the standard, to limit what an
  agent loads into its context. It refers to detail and does not hold it: a
  full list of an interface's members belongs in a document of the project's,
  and the manifest points to that document.
- Projects send schema suggestions to this session, which collates them for the
  Maintainer's periodic review. They are kept out of git, because the repository
  and its website are public and the entries name projects; only the generic
  change that follows from a ruling is committed.
- The contents of a project's manifest belong to that project. This session
  keeps the format, the schema and the prompt, and collates suggestions; it is
  not involved with what other projects write in their files.
- `PROMPT.md` is tried only on the Maintainer's own projects, in scratch clones.
  The tests judge the prompt, and their output is thrown away.
- Every word that classifies something is freeform, and the standard lists Well
  Known values for it, so that projects use one word for one thing. The lists
  are in section 10 of the specification and nowhere else in it.
- From the first review of the suggestions. Added: `availability` on
  interfaces, routes and distribution entries, the most requested; on a
  standard, `deviations`, while `conformance` stays text; on interfaces,
  `limits`, `authentication` and `requirements`; on references, `section`, so
  that a pointer can name part of a document; the words `self-hosted`,
  `fuzzing`, `coverage` and `user-interface`. `stack.name` is optional, so that
  nobody invents one.
- From the same review, declined: a field for a specification that only a
  running instance serves, and lists of authorisation scopes. Waiting for a
  second request: a standard's optional features, an interface's URL prefixes,
  a component in several directories.
- An interface that only the project itself uses is not listed, and an
  interface's specification may be a planning document where that is what
  defines it today.
- `transports` is a stack of layers, outermost first, and not a list of
  alternatives, because a cold reader could not tell which it was. An interface
  with two ways to connect is two entries.
- Licence: the specification and documentation are CC BY 4.0; the schema and
  the examples are MIT.
- Checking is by the stock validator (`check-jsonschema`) and by eye. The
  project writes no checker of its own until the format has been tried on
  real projects.
- The README is the explanation and the adoption guide. There is no separate
  authoring guide.
- `PROMPT.md` is a stock prompt that has a coding agent create a project's
  manifest. The README's "Getting started" points to it by URL, and the
  specification refers to it.
- No personal name, machine name or address appears in this repository's files,
  commit messages, authorship or tags. The person who decides is "the
  Maintainer". The exceptions are the copyright notices, and the account name
  in this project's own addresses, which every manifest carries.
- Work happens on `develop`; `main` is reserved for stable states.
- Releases are `0.y.z` while version 1 is a draft; `1.0.0` is the release
  that publishes it. The draft was released as 0.1.0.

## Draft choices

Made in writing the draft and awaiting step 1. The reasons are in
`docs/rationale.md`.

| Choice | What the draft does |
|---|---|
| Sections | `project`, `stack`, `integration`, `interfaces`, `standards`, `distribution`, `dependencies`, `components`, `documentation`, `verification`. |
| Dropped from the sketch | `capabilities`, `extensions`, `manifest_version`; `architecture` became `components`. |
| Lists | Flat. `integration` is a list of routes, each with a `use_when`. |
| Standards | Their own section, `url` required. Interfaces name them by `name`; an interface's `specification` is the project's own definition. |
| Interfaces | `direction` (`provides`, `consumes`) is separate from `role` (free text). |
| Dependencies | Three fields: `kind`, `relationship` (`requires`, `optional`, `conceptual`), `needed_for`. |
| Stack | Membership is separate from dependency. A sister that is needed appears in both. |
| Vocabularies | Freeform, with Well Known values: any string is accepted. `kind` is the one word for "what sort of thing". |
| References | A string, or a mapping with `path`, `url` or both. Authority is per document: `normative`, `reference`, `informative`. |
| Absence | Absent is unstated; an empty list is a statement. |
| Extension | Unknown fields are allowed anywhere; `x-` names are reserved for projects. |
| YAML | Plain data only: no tags, anchors, aliases or merge keys. |
| Commands | None in a manifest. |
| Placement | One manifest per repository, at the root. |
| Required | `$schema` (first key), `project.name`, `project.description`, and the opening comment. |
| After publication | A version gains optional fields and Well Known values; nothing else changes. |
| Examples | Fictional (Pebble, Flint, the Stone stack). A real project's manifest lives in that project. |

## Open questions

Expected to be answered by step 3.

- Monorepos: should a subdirectory be able to carry its own manifest?
- Should `stack` be a list, for a project that belongs to more than one?
- Is `status` worth keeping, given that it goes stale?
- How does a reader with only an installed package, and no checkout, find the
  project's manifest?
- A checker of the project's own (broken paths, unmatched names, the opening
  comment, `$schema` first): whether, and in what.
