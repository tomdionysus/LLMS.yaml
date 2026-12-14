# LLMS.yaml - Active Work

Last updated: 2026-12-14. `COMPLETED.md` is the record; items move across as
they land.

## Resume here (2026-12-11: 0.10.0 is out)

**0.10.0 is the latest release**, on `origin` and `forge`, and served by GitHub
Pages at `https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml`. Next, in
order. All work stopped on 2026-12-11 on the Maintainer's order. On 2026-12-14
they resumed this session for one piece only, below; the rest stays stopped.
On 2026-12-14 the Maintainer said to push `develop` everywhere, `forge`
included.

0. **0.11.0 is prepared on `develop`, not released: contracts, a check command,
   staleness and `project.technology`**, from an outside reader's suggestion
   (the Maintainer pasted it; do not name the person or their tools in public
   files). Every check passed on 2026-12-14: metaschema; schema on our manifest,
   both examples and the 20 live copies; checker on ours (also with `--stale`)
   and the examples; 32 checker tests; visualiser typecheck, 72 tests and build.
   Committed as "Link evidence to interfaces, add technology and a staleness
   note", with "Describe 0.11.0" after it, and `develop` pushed to `origin` and
   `forge`. The Maintainer said not to release yet (2026-12-14). The fix to a
   visualiser test that the TLC entry broke, and this note, are committed and
   wait on the word to push. To release: on the Maintainer's word, merge
   `develop` into `main`, tag `0.11.0`, push both to both remotes, confirm Pages
   served it, then move this item to `COMPLETED.md`. The design:
   - `verification` entries gain `interfaces` (names of interfaces the evidence
     covers; checked like `components`), `obligations` (ids in the contract),
     `tools` (names of the tools that check it, listed under `dependencies`
     with kind `tool` where a URL is wanted; Flint lists TLC) and `check`
     (the command line the project runs to check it, from the repository
     root). Kinds `contract` and `proof` join 10.20.
   - `check` is the one command a manifest may hold. Section 4.1 says a reader
     MUST NOT run it because it read it; running it is for a person or the
     project's own hooks and CI. 6.3 becomes "no build or install commands".
     Update `rationale.md` (line 42), `writing.md` (line 103), `PROMPT.md`
     (line 141).
   - `project.technology`: `languages`, `platforms`, `runtimes`, `frameworks`,
     `build`, each a list of strings; platforms have Well Known words in a new
     10.21. Say how it differs from `context.environment` (sentences) and
     `dependencies` (versions and reasons).
   - The checker's `--stale` option notes a normative document the manifest
     points at that changed after the manifest did, by a `History` port in
     `manifest_check.py` (fake in the tests) and a read-only git adapter in
     `check.py`, with repository settings that could run a program turned off.
     It says nothing while the manifest itself has an uncommitted change.
     Default runs stay git-free. `checking.md` gains a sample
     pre-commit hook running the checker and the project's own tools.
   - `CREDITS.md` credits the suggestion to "Contributor NG". The Maintainer
     is clearing the full name with that person; replace the placeholder only
     on the Maintainer's word, and keep the name out of every other file.
   - Flint gains `technology` and a contract entry; our own `LLMS.yaml` gains
     `technology` and `check` on its two test entries. The visualiser is not
     changed now: showing proven edges is later work.

1. This session: answer the projects' questions about the format, and tell the
   session that coordinates them of a live file that fails the checker or of a
   `manifest` link that does not open. Every project the Maintainer ordered to
   have a live `LLMS.yaml` has one. The 20 copies fetched by
   2026-12-11 pass; `build/live.py` with the repository names fetches and
   checks again.
2. Projects use 0.10.0, `distribution.images` above all, since
   only one has tried it. This session then asks the Maintainer again about step
   6, version 1.0.0. Steps 1 to 5 are met, every suggestion and open question is
   ruled on, and the editor check passes.

Three local files, not in git and with no other copy, hold the projects' reports
on the format, so do not delete `build/suggestions/` or `build/skeleton/`:

- `build/suggestions/SUGGESTIONS.md`: the reports and suggestions, each with its
  ruling. New entries start at 47.
- `build/suggestions/SURVEY.md`: the survey's replies and their collation.
- `build/skeleton/LLMS.yaml`: the starting file the projects were given.

`forge` is the Maintainer's own git server. They order that everything on
GitHub is held there too, so each push to `origin` needs one to `forge`, and
both wait for their word. The push token is in a file outside the repository,
read by a credential helper in this clone's own git configuration.

Known and unresolved:

- Pushes to `forge` were held from 2026-12-11 for work on the server; the
  Maintainer's own order to push everywhere ended the hold for this repository
  on 2026-12-14.
- The push of 0.1.1 to `main` did not start the Pages workflow, for a reason
  not found; later pushes did. After a push to `main`, check that a run
  appears, and start one with `gh workflow run pages.yml --ref main` if not.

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
   Met on 2026-12-11: see `COMPLETED.md`.
2. **CI.** A workflow that runs `check-jsonschema` on the schema, and it and the
   project's own checker on every manifest in the repository, on `develop` and
   before the Pages deployment on `main`, so that a broken schema cannot reach
   its URL.
   Gate: CI is green on `develop`.
   Met on 2026-12-11: see `COMPLETED.md`.
3. **Prove it on real projects.** A manifest for each of three projects of
   different kinds (a library, a service that implements an outside standard, a
   hardware or firmware project), each written by that project's own session in
   its own repository. Each session reports what it could not say, what it had
   to bend, and which fields it left empty. The schema changes here, as often as
   it needs to, each change after the Maintainer has reviewed the suggestion
   behind it.
   Gate: three real manifests validate, and no report is left unanswered.
   Met on 2026-12-11: see `COMPLETED.md`.
4. **Cold read.** Give an agent with no knowledge of the convention a
   repository that holds a manifest, and ask it what the project is, how it
   would integrate with it and which standards bind it. Then plant an
   instruction in a manifest and confirm that an agent following section 4 of
   the specification does not act on it.
   Gate: the answers are right from the manifest alone, and what was
   misunderstood has been fixed in the opening comment or the field names.
   Met on 2026-12-11: see `COMPLETED.md`.
5. **Identity across repositories.** Settle how one manifest identifies a
   project, an interface and a standard so that another manifest can refer to
   the same one, and change the schema for it.
   Gate: the Maintainer has ruled on the design, and the manifests of two real
   projects refer to each other by it.
   Met on 2026-12-11: see `COMPLETED.md`.
6. **Publish version 1.** The Maintainer's act, on their word: merge to `main`
   and tag `1.0.0`. The draft is already served at the schema's URL; this step
   is the promise that it stops changing.
   Gate: `1.0.0` is on `main` and the URL serves it. From then version 1
   changes only as section 7 of the specification allows.
7. **Adoption.** The stack's projects carry manifests that name one another
   through `manifest` URLs. Then SchemaStore, and asking agent developers to
   read `LLMS.yaml` natively.

Steps 3, 4 and 5 may run side by side. Nothing in step 6 or 7 starts before all
three gates are met.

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
  a component in several directories (since accepted, see below).
- An interface that only the project itself uses is not listed, and an
  interface's specification may be a planning document where that is what
  defines it today.
- A public file names a project only if that project's repository is already
  public. It holds for manifests, for the examples and for the schema's site.
- `transports` is a stack of layers, outermost first, and not a list of
  alternatives, because a cold reader could not tell which it was. An interface
  with two ways to connect is two entries.
- Before any release, `LLMS.yaml` is updated and rationalised. The Maintainer
  ordered it for every project, and it holds for this repository's own manifest.
- Licence: the specification and documentation are CC BY 4.0; the schema and
  the examples are MIT.
- From the survey of 17 projects, each asked what it wants as a reader of its
  dependencies' manifests:
  - One optional field under `project` gives the release the manifest was last
    checked against. It was the most requested thing. An old value is still
    true, and a manifest without the field stays valid. A `since` on interfaces
    and limits was offered and not chosen.
  - The specification defines three levels of validation: the schema; inside the
    manifest, where names and paths must resolve; and external links. The
    project keeps one small checker for the first two. This replaces the
    earlier decision to write none. The reason: the rules a schema cannot
    express were checked only by eye.
  - Advice, with no new fields: give a dependency's version as a number or a
    range; link the changelog or upgrade notes; link a limit or guarantee to its
    evidence; list only the standards a consumer meets; leave out dependencies
    needed only for tests; and mention the manifest in the project's
    instructions for agents. Readers wanted these, and most of the fields
    existed and were missed.
  - A graph of manifests across projects is a goal of version 1. How projects,
    interfaces and standards are identified across repositories is settled
    before 1.0.0, although it delays the freeze.
  - For that graph: a project's identity is the URL of its own manifest, which
    a program can fetch directly; a project without a manifest has none. The
    repository's URL was recommended and not chosen. An interface a project
    consumes names its provider by the dependency's name and the interface's
    name there. Two standards are the same when their `identifier` matches, or
    their `url` where the publisher gives none.
  - When a manifest moves, the old file names the new URL, and a reader accepts
    it only if the manifest there gives the same URL for itself. Otherwise any
    file could claim to be another project.
  - No field is removed on the survey's evidence, because its readers already
    know the projects they read about.
- The file an agent writes is short by default: about 150 lines, with a reason
  given past 300. The prompt reminds the agent that a manifest points to other
  documents. The reason: the README promises one short file, and without a
  length two agents wrote 496 and 968 lines.
- The README is short and sells the idea: the one line that has an agent write
  the file comes first, because that is what most people will do, and then the
  smallest example. Everything else is in four guides in `docs/`. This replaces
  the decision that the README was the adoption guide. The reason: it was dense,
  and it made the idea look like one more headache.
- `PROMPT.md` is a stock prompt that has a coding agent create a project's
  manifest. The README points to it by URL, and the
  specification refers to it.
- No personal name, machine name or address appears in this repository's files,
  commit messages, authorship or tags. The person who decides is "the
  Maintainer". The exceptions are the copyright notices, and the account name
  in this project's own addresses, which every manifest carries.
- Work happens on `develop`; `main` is reserved for stable states.
- The Maintainer, 2026-12-10: the project's version is in the manifest, and the
  visualiser shows it. It is `project.version`, the latest release. This session
  chose to make it optional, so that no manifest already written becomes
  invalid, and to keep `checked_against`: where the two differ, a release was
  made without checking the manifest. It replaces the earlier choice to leave
  the current version out.
- Releases are `0.y.z` while version 1 is a draft; `1.0.0` is the release
  that publishes it. The draft was released as 0.1.0.

The checker, chosen by this session and open to change:

- It is Python, in `checker/`, under the MIT licence like the schema, and needs
  `jsonschema` and `ruamel.yaml`. The stock validator is Python too, and a
  YAML 1.2 parser is needed to read `3.10` and dates as the specification does.
- `--skip-paths` is for a manifest outside its repository, which the fictional
  examples are.
- The field is `project.checked_against`, and the README and the specification
  say to check the whole manifest before each release and then set it.

From the questions of 2026-12-11:

- CI runs the project's checks on each push to `develop`, and before `main` is
  published. The reason: a push to `main` puts the schema at its URL.
- A component's `path` may be one directory or a list. Two projects had a part
  in several directories, and no manifest becomes invalid.
- The visualiser's settings are kept in the browser, like the loaded projects.
- `filesystem` and `stylesheet` are Well Known kinds of interface. A testing
  library is an `api`.
- A file of code may be the normative definition of an interface. The guides
  say so, and `authority` gains no word for it.
- Constraints stay plain sentences, and one says in words that it is a known
  fault. The reason: faults change often and would make a manifest stale.
- The suggestions that only one project has made gain no field. Each returns if
  a second project asks for the same thing.
- `distribution.images` lists firmware, FPGA and disk images: what boards and
  parts each is for, and the package that carries it. The reason: `binaries`
  demands an operating system, and a program could not tell which image fits
  which board.
- `spi`, `i2c`, `i2s`, `gpio`, `usb` and `device-node` are Well Known
  transports.
- Conditions on limits, and alternatives and conflicts among dependencies, gain
  no fields: the guide says how to write them today.
- `stack` stays one stack, and `status` stays. Of 20 real manifests, 17 are in
  one stack and none is in two, and 18 give a status.
- A reader with only an installed package follows the repository address in the
  package's details. Nothing is shipped in the package, because the paths in a
  manifest are true only in the repository.
- Under `distribution`, a thing is `unreleased` until the place it is fetched
  from serves it. No word was added for a state that lasts hours.
- `starttls` is a Well Known transport, so that a program can tell it from TLS
  from the start. A service that offers both has two entries.
- Evidence names the interfaces it proves (2026-12-14), rather than each
  interface carrying a contract block, so one field set serves every kind of
  proof and `verification` stays the one place for evidence.
- A manifest may hold one command: `check` on a verification entry (2026-12-14,
  the Maintainer, reopening "Commands: none"). Readers never run it unasked.
- Staleness: a sample hook in the guide, and an opt-in checker note
  (2026-12-14). Generated manifests were declined: intent cannot be generated.
- `technology` goes under `project` (2026-12-14), as part of what the project
  is.
- Git authorship is the Maintainer's real name and address (2026-12-14, their
  order: anonymity never meant stripping their credit in git). All 63 commits
  and the 14 tags were rewritten from the placeholder author, with the same
  trees, and force-pushed to both remotes; the old history is in
  `build/before-author-fix.bundle`. Content stays anonymised as before.
- 1.0.0 comes after a trial of 0.10.0, because `distribution.images` is new and
  a fault in it can be mended only before the format is frozen.
- The words of `authority` stay, as standards bodies use them, and a comment
  beside the first use explains them to a reader who has no schema.
- The checker points out a field that the schema does not define, unless its
  name begins with `x-`. It is a note: unknown fields stay valid, so that a
  reader with an older copy of the schema copes with a newer manifest.

## Draft choices

Made in writing the draft, and all confirmed by the Maintainer on 2026-12-11, so
they are decisions like those above. The reasons are in `docs/rationale.md`.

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
| Commands | None in a manifest, except `check` on a verification entry (reopened 2026-12-14). |
| Placement | One manifest per repository, at the root. |
| Required | `$schema` (first key), `project.name`, `project.description`, and the opening comment. |
| After publication | A version gains optional fields and Well Known values; nothing else changes. |
| Examples | Fictional (Pebble, Flint, the Stone stack). A real project's manifest lives in that project. |

## Open questions

None. The last five were answered on 2026-12-11: see "Decisions".
