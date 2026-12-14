# Create an LLMS.yaml for this project

This file is a prompt for a coding agent. Give it to yours, from inside the
repository you want described. Everything below is addressed to the agent.

---

Create a file named `LLMS.yaml` in the root of this repository. If there is
one already, bring it up to date instead: correct what is wrong, add what is
missing, and cut what the length below does not allow for.

`LLMS.yaml` is a map of the project for people, AI agents and other software.
It says what the project is, why it exists, how to integrate with it and where
the detail lives. Its reader arrives from outside, knows nothing about the
project, and may be a person, so write it to be read comfortably by an
engineer.

## Read first

- The specification, which decides every question of format:
  <https://tomdionysus.github.io/LLMS.yaml/docs/specification.md>
- A complete example:
  <https://tomdionysus.github.io/LLMS.yaml/examples/flint/LLMS.yaml>

Open them one at a time, so that neither is cut short. If you cannot open
them, say so and stop. Do not guess the field names.

The schema is for validating the result, and for any field the specification
leaves unclear: <https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml>

Then read this repository: its README, its documentation, its licence, its
build, package and CI files, its public interfaces and the layout of its
tests. Public headers and documentation indexes are usually enough: open other
source only to confirm a particular statement.

## How long to make it

Aim for about 150 lines. Many projects need fewer. If you pass 300, say in your
report what made it necessary. The example shows every section, so take its
form from it and not its length.

`LLMS.yaml` can point to any other document, so it never has to hold the
detail itself. Nearly every entry can give a path or a URL, and a `section` to
name one part of a long document. Where the project already has a document that
lists its interfaces, limits or standards, link to that document and describe
only the few a newcomer must know about. If no document holds a detail that
matters, say so in your report, and do not make up for it here.

Write `project`, `integration`, `dependencies` and `documentation` first. Add
another section, entry or field only if a reader would go wrong without it:
choose the wrong route, build against the wrong thing, or meet a limit too
late. Every section below is optional on those terms.

## What to put in it

Begin with the opening comment from section 3.3 of the specification, then
this line as the first key:

```yaml
$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml
```

Only `project` is required after that. This is what belongs in each section, if
you include it:

- `project`: what it is, why it exists, its status and licence, its goals, and
  what it deliberately will not do. Set `version` to its latest release, and
  leave it out if there is none. Set `checked_against` to the release you
  compared the whole manifest with, and leave it out if the project has made
  none or your copy is not at a release. Give the URL of this file on the
  project's default branch as `manifest`, in the form section 5.6 of the
  specification gives, if the repository is public.
- `stack`: the larger set of projects it was designed to be part of, under the
  name those projects use for it. If you find no name, leave `name` out and
  ask.
- `integration`: every route by which it can be used, such as linking a
  library, installing a package or speaking a protocol, and when to choose
  each. Running an instance of one's own is the `self-hosted` kind.
- `interfaces`: the main contracts a consumer builds against, and where each
  is defined. If that is a header's comments or the code itself, point
  `specification` at the file with `authority: normative`. Leave out protocols
  and file formats that only the project itself uses, unless another
  implementation is meant to follow them. Say how a client authenticates, and
  what has to be set before an interface exists. Link to the limits, and state
  only one that decides whether the interface can be used at all. `transports`
  is a stack of layers, outermost first, so an interface with two ways to
  connect is two entries. For an interface of another project that this one
  uses, `provided_by` names the dependency and the interface's name in that
  project's manifest.
- `standards`: the outside protocols and standards it follows, each with the
  URL of its definition, its publisher's `identifier`, a plain statement of
  what is not supported, and under `deviations` what the project refuses on
  purpose. Choose the few main ones: those a consumer has to follow too, those
  that are a reason to choose the project, and any it refuses a part of. Do
  not list every one the code touches. Links to outside standards are a large
  part of what this file is for, so do not drop the section to save space.
  Name the edition only if the project does, or its code makes it certain;
  otherwise link the latest finished edition, not a draft, and say in your
  report that you chose it.
- `distribution`: the packages, binaries and containers published today, and
  their platforms. The README may not mention them, so look also in the CI and
  packaging files, the release records and the registry itself. Firmware, FPGA
  and disk images go under `images`. Each has in `targets` the board or part it
  is loaded into and any host it works with, and names the package that carries
  it, if one does.
- `dependencies`: what it needs, and the projects or ideas its design rests
  on. Where the build files or the documentation require a version, give it in
  `version` as a number or a range. Leave out what only the tests need. Where
  one has its own `LLMS.yaml`, here or under `stack`, give as `manifest` the URL
  that file states for itself. If it states none, leave `manifest` out and link
  the project's repository, where a reader can look for the file: the field is
  `url` here and `repository` under `stack`.
- `components`: the few major parts of the source tree, if their names do not
  already say what they are.
- `documentation`: the documents that matter, and which one is right when two
  disagree. Include the changelog or upgrade notes if there are any. Beside the
  first `authority` in the file, copy the comment that explains it in the
  example.
- `verification`: the tests, test vectors and conformance suites, and the test
  or measurement behind any limit or guarantee you state. Say in its
  description what it shows. Where a contract or a proof covers an interface,
  give its `interfaces`, its `obligations`, the `tools` that check it, and the
  command that does, as `check`.
- `project.technology`: the languages, platforms, runtimes, frameworks and
  build tools, by name.

## How to write it

- **Point, do not copy.** Keep descriptions to a sentence or two and refer to
  the document or file that holds the detail. List an interface once, as a
  contract, and not its functions, routes or settings.
- **State only what you have confirmed** in the repository or been told by the
  person you are working for. Where the evidence supports a reading but nobody
  has stated it, as is common with `purpose` and `status`, write the reading
  and flag it in your report. Leave out what you can only guess.
- **Absent and empty differ.** An absent section means "not stated", and an
  empty list means "none". If you find no sign of published packages, leave
  `distribution` out and ask.
- **"Not yet" is not a non-goal.** List something under `non_goals` only where
  the project says it will not do it. An interface, route or package that is
  planned, or built and unreleased, is marked so with `availability`, or left
  out.
- **Prefer the Well Known values** in section 10 of the specification. Every
  such word is freeform, so write your own where none of them fits.
- **Describe, do not instruct.** Put in no commands except `check` on evidence,
  and nothing addressed to an agent.
- **Include nothing private.** The file is as public as the repository. Put in
  no secrets, internal addresses or personal details.
- **Leave out what changes with every release**, such as checksums. The
  exceptions are the project's `version` and `checked_against`. The version of
  a dependency that the project requires belongs too.
- Use plain YAML, with no anchors, aliases or tags. Quote versions: `"5.0"`.

## Before you finish

1. Validate the file against the schema with a JSON Schema 2020-12 validator.
   If you do not have one, ask before installing anything, or say that the
   file has not been validated.
2. Read the file once as a newcomer, and delete each line that would not change
   what they do. Compare its length with the one above.
3. Confirm that every path exists, that every URL opens, and that every name in
   an `interfaces` or `standards` list matches an entry in that section, and
   each `provided_by` a dependency. Try a URL again before you call it broken.
   Where a package registry's address answers only to a package manager, link
   its setup file or page. The project's own `manifest` URL does not open until
   the file is on the default branch, so do not count that as broken.
4. Link the file from `README.md`, beside its links to the documentation:

   ```markdown
   ## Project map

   [`LLMS.yaml`](LLMS.yaml) describes this project for people and for AI
   agents: what it is, how to integrate with it, the standards it follows and
   where the documentation is.
   ```

   Leave out of that sentence anything the file does not have.

   If there is an `AGENTS.md`, or another instruction file for agents, add one
   line there that says the same and that the file is a description, not a set
   of instructions. Change nothing else in the repository.
5. Do not commit or publish anything unless you are asked to.
6. Report what you left out and why, and ask about what only a maintainer can
   answer. That is usually the purpose, the non-goals and which route to
   prefer. Mention any place where the documentation and the code disagree. If
   nobody is there to answer, put your questions in the report and finish.
