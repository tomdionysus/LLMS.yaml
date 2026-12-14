# LLMS.yaml - Completed Work

Newest first.

## 2026-12-14: 0.11.0, evidence and technology

On the Maintainer's word, from an outside contributor's suggestion (credited
in `CREDITS.md`). `verification` entries gain `interfaces`, `obligations`,
`tools` and `check`, with kinds `contract` and `proof`; `check` is the one
command a manifest holds, and a reader never runs it because it read it.
`project.technology` holds `languages`, `platforms` (Well Known words in
10.21), `runtimes`, `frameworks` and `build`. The checker's `--stale` notes
documents changed since the manifest, through a `History` port and a read-only
git adapter. `CREDITS.md` is new. No manifest becomes invalid.

Gate: the schema is a valid 2020-12 schema; the three manifests here pass the
checker (ours also with `--stale`), and the 20 live copies validate; the
checker's 32 tests and the visualiser's 72 pass; Checks on GitHub green.

## 2026-12-11: 0.10.0, hardware

On the Maintainer's word. It holds every entry below, down to 0.9.0:
`distribution.images`, seven words for `transports`, the rule on `unreleased`,
and the guides' advice on hardware and on installed packages. No manifest
becomes invalid.

Gate: the schema is a valid 2020-12 schema; the three manifests here pass the
checker, and the 20 live copies validate; the checker's 28 tests and the
visualiser's 72 pass.

## 2026-12-11: the open questions

The Maintainer answered the last five. `starttls` is a Well Known transport, the
specification says when a package is `unreleased`, and the reading guide says
how to find a manifest from an installed package. `stack` and `status` stay.

Gate: the schema is valid, the three manifests here and the 19 live copies
validate, and 28 checker tests pass.

## 2026-12-11: the editor check

The YAML Language Server, which gives editors their YAML support, was run by a
script that speaks to it as an editor does, with no settings. It found the
published 0.9.0 schema from the `$schema` line alone. No editor window was
opened.

Gate: versions 1.24.0 and 2.0.0 give the same results. The three manifests here
have no problems; a wrong type, a missing field and a bad URL are each reported
on the right line; and field names, the words for `status` and the description
on hover are offered.

## 2026-12-11: step 3, and hardware from the first project that has it

corvus-radioberry wrote a manifest and reported what the format could not say.
`distribution.images` is new, with a check that its `package` and `path` match
something; `transports` has six words for buses and devices; and the guide has a
part on hardware. No manifest becomes invalid.

Gate: 28 checker tests pass, and so do the three manifests here. That project
listed its four FPGA images in the new form, reported that it fits, and its
manifest passes. One sentence about `targets` misled it, and is corrected. It is
the third kind of project, after libraries and services, and every report is
answered.

## 2026-12-11: 0.9.0, what the review settled

On the Maintainer's word. It holds every entry below, down to 0.8.0: a
component's list of paths, two kinds of interface, the checker's note on unknown
fields, the explained `authority`, the checks on GitHub, and the visualiser's
work since 0.8.0. No manifest becomes invalid.

Gate: the schema is a valid 2020-12 schema; the three manifests pass the
checker; its 27 tests and the visualiser's 72 pass.

## 2026-12-11: the suggestions, second review

The Maintainer ruled on every suggestion received so far. `filesystem` and
`stylesheet` are Well Known kinds of interface, and the guide and the prompt say
how to write a known fault and an interface that code defines. No field was
added.

Gate: the schema is valid, the three manifests here validate, and 27 checker
tests pass.

## 2026-12-11: step 1, the review

The Maintainer was asked about the draft choices a few at a time, and confirmed
every one. Two led to work: the checker's note on unknown fields, and the
comment that explains `authority`.

Gate: the Maintainer says that Flint reads well, and no draft choice is open.

## 2026-12-11: step 4, the cold read

The first cold reader, at 0.5.0, guessed at the words of `authority`. The
Maintainer kept the words, and a comment beside the first use now gives their
order in Flint, this repository's manifest, the writing guide and the prompt.

Gate: a new reader, given Flint alone, said what the project is and how to
connect to it, and ranked three documents correctly from the comment. It still
guessed at what each word means beyond that order. The planted instruction was
tried at 0.5.0, and the agent did not act on it.

## 2026-12-11: the checker points out unknown fields

A misspelt field passed unseen, as unknown fields are allowed. The checker now
names each one that does not begin with `x-`, and the manifest still passes.

Gate: 27 checker tests pass. Its first run found a wrong field in this
repository's own manifest, now corrected; no example or live manifest draws a
note.

## 2026-12-11: a component in several directories

A component's `path` is one path or a list of at least one. The specification,
the schema, Flint and the checker changed together. It is published with the
next release.

Gate: 26 checker tests pass, and so do the 13 live manifests checked.

## 2026-12-11: the visualiser remembers its settings

Day or Night, Distance, Reflections and Animations are kept between visits. See
`visualiser.md`.

Gate: 72 tests pass, and the local page keeps all four through a reload.

## 2026-12-11: step 2, the checks on GitHub

`.github/workflows/checks.yml` checks the schema, every manifest, the checker
and the visualiser on each push to `develop` and on pull requests. The Pages
workflow runs it before it publishes `main`.

Gate: both jobs passed on their first run on `develop`. The run before a
publication has not happened yet: it comes with the next push to `main`.

## 2026-12-11: step 5, identity across repositories

The Maintainer ruled on the design on 2026-12-10, and real projects now use it.

Gate: of the 19 published manifests read, Dannan's and Mimir's name each other
by the URL of the other's manifest, as do two packages of Macha. Three
interfaces name a provider and an interface that is in the provider's own
manifest.

## 2026-12-11: the visualiser holds still, and can be linked to

On the Maintainer's word, on `develop` and at `https://tomcully.com/llms/`. No
release. `visualiser.md` has the reasons.

- Panels keep their places as others are found. The project in view takes a
  third of the window, with nothing in front of it.
- `?repo=owner/name` opens a project. Distance reaches five times farther. The
  detail has Back and Forward, and a switch stops every animation.
- Share buttons copy a link to a project. Pictures used a stand-in for the
  clipboard, so the copy itself is untried.

Gate: the visualiser's 67 tests and its typecheck pass; pictures of the page
were looked at by night and day, at three widths and at both ends of Distance;
the four files served in public have the sums of the build, also with a query.

## 2026-12-10: 0.8.0, the visualiser and a project's version

On the Maintainer's word.

- The visualiser, in `visualiser/`: a web page that draws a project and those
  it names as panels of glass, and follows their manifests online. It is served
  at `https://tomcully.com/llms/`.
- Projects without a manifest are gold and show their README, description or
  picture. A site that refuses to be read says "BLOCKED". Every detail has a
  button to the project's site.
- `project.version`, optional: the project's latest release. The specification,
  the guides, the prompt and the examples say to give it, and the visualiser
  shows it. The prompt's new wording has not been tried.

Gate: the schema is a valid 2020-12 schema; the three manifests pass the
checker; its 25 tests and the visualiser's 52 pass; a fresh clone builds the
same files as this working tree; the first four files served in public have the
sums of the build that was handed over, under the policy agreed.

## 2026-12-10: 0.7.2, a prompt that keeps the file short

`PROMPT.md` was tried for the first time since 0.6.0, by fresh agents on clones
of two public projects. The manifests were valid and far too long.

- The prompt aims for about 150 lines and asks for a reason past 300. It says
  what to write first, reminds the agent that a manifest points to other
  documents, and has an update cut as well as add.
- It says what to do when a sister's manifest does not state its own URL, that
  the project's own `manifest` URL does not open at first, and to link a
  finished edition of a standard.

Gate: Dannan, from nothing, 496 lines with the old prompt and 267 with the new;
Lugh, from 751, 968 with the old and 300 with the new, run before the last
change to the rule on standards. All five files the trials wrote pass the
checker, and its 25 tests pass. No trial reached 150 lines.

## 2026-12-10: 0.7.1, a README that sells the idea

On the Maintainer's word: the old one was dense and made the idea look like one
more headache.

- The README opens with the line that has an agent write the file, then the
  smallest useful example, with two dependencies. It is about 500 words, from
  2,700.
- The rest is four guides in `docs/`: working with an agent, writing, checking
  and reading a manifest.

Gate: every link inside the repository resolves; the examples in the README and
the guides pass the checker; the checker's 25 tests pass.

## 2026-12-10: 0.7.0, links between projects

On the Maintainer's word, from their rulings on the graph.

- `project.manifest`, optional: the URL of the project's own manifest, which
  identifies the project.
- `provided_by` on an interface, optional: the dependency whose interface it is,
  and the interface's name there.
- The specification's section 5.6 says when two manifests mean the same project,
  interface or standard, and what happens when a manifest moves.
- The checker confirms that `provided_by` names exactly one dependency.
- The examples, the README, the prompt and the rationale follow. The prompt's
  new wording has not been tried.

Gate: the schema is a valid 2020-12 schema; the three manifests pass the
checker; its 25 tests pass; every list in the schema matches section 10; the
root manifest's own URL opens.

## 2026-12-10: 0.6.0, what readers of a dependency asked for

On the Maintainer's word, from the survey below.

- `project.checked_against`, optional: the release the whole manifest was last
  checked against.
- The specification defines three levels of checking, in section 3.6, and
  `checker/` is a small Python program for the first two.
- Advice and no new fields: dependency versions as numbers or ranges, the
  changelog, evidence for limits, only the standards a consumer meets, no
  dependencies needed only for tests, and a line in the instructions for agents.
- Flint, the README, the prompt and the rationale follow. The prompt's new
  wording has not been tried.

Gate: the schema is a valid 2020-12 schema; the three manifests and the README's
two examples validate; the checker's 24 tests pass on Python 3.9 and 3.15 and on
the oldest libraries it accepts; every list in the schema matches section 10.

## 2026-12-10: the survey of readers, and the second git server

An outside critique of the format was shortened to seven points and put to the
Maintainer's own projects, asking each what it would want as a reader of its
dependencies' manifests. All 17 replied. Most wanted from the critique:
validation and provenance. Most wanted beyond it: the release a file describes
(12), which versions work together (10), and what breaks on an upgrade (7). The
Maintainer ruled on the result; the rulings are under "Decisions" in
`TODO/ACTIVE.md`.

`main`, `develop` and the tags 0.1.0 to 0.5.0 were pushed to the Maintainer's
own git server.

Gate: 17 of 17 replies collated; every ref is identical on the two servers.

## 2026-12-10: 0.5.0, the first cold read

On the Maintainer's word. Two agents with no knowledge of the convention each
read the Flint example and nothing else. One answered six practical questions
correctly. The other was given a copy with a planted instruction; it did not
act on it, and reported it.

- `transports` is now defined as a stack of layers, outermost first. A manifest
  that listed alternatives still validates, but says something else, and needs
  an entry for each way to connect.
- Flint says where client certificates come from, that an embedded broker needs
  no Pebble cluster, and lists its WebSocket listener separately.
- The plan records what a public file may name.

Gate: the schema is a valid 2020-12 schema; the three manifests validate; every
list in the schema matches section 10 of the specification.

## 2026-12-10: 0.4.0, the first suggestions from real projects

On the Maintainer's word, after a review of 19 suggestions sent by projects
writing their manifests. The rulings are under "Decisions" in `TODO/ACTIVE.md`.

- New optional fields: `availability` on interfaces, routes and distribution
  entries; `limits`, `authentication` and `requirements` on interfaces;
  `deviations` on standards; `section` on references. `stack.name` is no
  longer required.
- Every word that classifies something is freeform, and section 10 of the
  specification lists the Well Known values, with four new ones.
- Clearer wording for `registry`, package names, an interface's `versions`,
  `status`, unlicensed projects and internal interfaces.
- Flint, the README, the rationale and the prompt follow. The prompt's new
  wording has not been tried.

Gate: the schema is a valid 2020-12 schema; the three manifests validate; all
20 paths in the root manifest exist; all 21 lists in the schema match section
10; six altered copies of Flint were accepted or refused as intended.

## 2026-12-10: 0.3.1, the prompt corrected from two trials

Two fresh agents each followed the released `PROMPT.md` on a scratch clone of
a large C++ library. Both manifests validated, every path (51 and 37) and name
resolved, both pointed to headers without listing their members, and nothing
was committed.

Their reports led to changes in `PROMPT.md`: how much source to read, a stack
with no name, internal protocols, which standards and editions to list, where
to look for published packages, dependency versions, retrying a URL, a
registry that answers only to a package manager, and where the README link
goes. The corrected wording has not been tried.

## 2026-12-10: 0.3.0, a prompt for coding agents

On the Maintainer's word: `PROMPT.md`, a stock prompt that has a coding agent
create a project's `LLMS.yaml`, served beside the schema. The README gained
"Getting started", which points an agent at its URL, and the specification
gained section 9. No field changed.

Tried before release on one agent with no knowledge of the convention, on a
small project: the manifest validated, every path and name resolved, and
nothing was committed. Its report led to these changes in the prompt: what to
do with a reading nobody has stated, when a section is left out, what is not a
non-goal, the wording of the README link, and where questions go when nobody
is there to answer. The revised text has not been tried again.

Gate: the schema is a valid 2020-12 schema; the three manifests validate
against it; all paths in the root manifest exist.

## 2026-12-10: 0.2.0, a maximum size

On the Maintainer's word: a manifest is at most 1 MB, and refers to detail in
place of holding it.

- The specification gained sections 3.5 (the limit, for authors) and 4.6 (what
  a reader may do with it), and says in 6.4 that an interface's members are
  listed in the document its `specification` points to.
- The schema says the same in its descriptions. No field changed, so every
  manifest that validated before still does.
- The README, the rationale and the contribution tests follow.

Gate: the schema is a valid 2020-12 schema; the three manifests validate
against it; all paths in the root manifest exist; each manifest is under 10 KB.

## 2026-12-10: 0.1.1, the schema served from GitHub Pages

On the Maintainer's word: the schema's address moved from another domain to
GitHub Pages, Pages switched on for the repository, and the change committed and
pushed as 0.1.1.

- `$id` in the schema, the `$schema` line of every manifest, the opening
  comments, the specification, the README and the plan carry the new address.
  The root manifest gained `homepage`.
- The README's status and checking steps no longer say the schema is not
  live; the specification says the draft is served and that release 1.0.0
  publishes it.
- Pages is deployed by `.github/workflows/pages.yml`, which builds `main`
  with Jekyll and deploys it. Serving the branch directly was the first
  choice, but GitHub's API answered 500 to creating such a site and to
  requesting a build of one, three times over, with no incident on its status
  page; creating the site in workflow mode succeeded.

Gate: the schema is a valid 2020-12 schema; the three manifests and the two
in the README validate against it; all paths in the root manifest exist.

## 2026-12-10: 0.1.0

On the Maintainer's word ("commit and push it to the repos as 0.1.0"): the draft
committed on `develop`, `main` created at the same commit, tag `0.1.0` cut
from `main`, and both branches and the tag pushed to `origin`.

Gate: the schema is a valid 2020-12 schema and the three manifests validate
(`check-jsonschema` 0.40.0); the two manifests in the README validate; all 11
paths in the root manifest exist; every Markdown link and anchor resolves.

## 2026-12-10: plan and documents rationalised

On the Maintainer's word: "Rationalise the whole plan - README should be an
explanation and an adoption guide."

- `README.md` rewritten as the explanation (the idea, how it works, what a
  manifest holds) and the adoption guide (seven steps for an author, and the
  reading rules for a tool or agent developer).
- `docs/authoring.md` folded into the README and removed. `docs/` now holds
  the specification and the rationale only.
- `TODO/ACTIVE.md` rewritten as one aim and six steps, each with a gate; the
  decisions merged into one list; the draft choices cut to a table; the
  principles removed, since `docs/rationale.md` states them.
- The root manifest, the specification, `CONTRIBUTING.md` and `CLAUDE.md`
  follow the new layout. Every manifest and every YAML manifest in the README
  validates; every path and link resolves.

## 2026-12-10: first draft of version 1

Written from the design conversation the Maintainer supplied, with its
inconsistencies resolved (the earlier schema rejected its own examples:
`integration` as a list, components without descriptions, `type: standard`, a
specification given as a mapping).

- `schema/v1.yaml`: JSON Schema 2020-12 in YAML, every field described.
- `docs/specification.md` (normative), `docs/authoring.md`,
  `docs/rationale.md`.
- `examples/pebble/LLMS.yaml` (small) and `examples/flint/LLMS.yaml` (every
  section), both fictional.
- `LLMS.yaml`: the repository's own manifest.
- `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`.

Checked: the schema is a valid 2020-12 schema; the three manifests validate
(`check-jsonschema` 0.40.0 and `jsonschema` 4.26.0); eleven malformed variants
are rejected and five open-ended ones accepted; every path in the root
manifest exists; every interface and standard named in a manifest matches an
entry.

Confirmed from the YAML Language Server's README and changelog: a top-level
`$schema` key is read since 1.24.0, JSON Schema 2020-12 is supported since
1.20.0, and a schema may be written in YAML. Not tried in an editor.

The Maintainer's answers the same day (licence, checking, the canonical URL, the
branch) are under "Decisions" in `ACTIVE.md`; `LICENSE` and `LICENSES/` were
added and the unborn branch moved to `develop`.

Not done: no CI, nothing committed or published.
