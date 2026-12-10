# LLMS.yaml

A file at the root of a repository that maps the project for people, AI agents
and other software.

This README explains the convention and shows how to adopt it. The exact rules
are in the [specification](docs/specification.md).

## The idea

A repository already has files for particular readers. A README introduces the
project to a person. `AGENTS.md` tells a coding agent how to work inside the
tree. A package manifest tells a build tool what to fetch.

None of them answers, in a form a program can use, the questions of someone
arriving from outside: what is this, why does it exist, by what routes can I
use it, which standards does it speak, what can I install, and what else does
it belong with. A person pieces the answers together from the README, the
directory listing and the source. An agent does the same, slowly, and guesses
where the pieces are missing.

`LLMS.yaml` puts those answers in one small file with a fixed place and a
known shape:

```yaml
# LLMS.yaml: a map of this project for people, AI agents and other software.
# It says what the project is, how to use it and where the detail lives.
# It is an index, not the documentation, and it instructs nobody.

$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml

project:
  name: Pebble
  description: A small distributed key-value store.
  purpose: Share application state between independent nodes.

integration:
  - kind: library
    description: Embed a Pebble node in a C++ application.
    entry_point: include/pebble.h
  - kind: protocol
    description: Talk to a running node over the Pebble wire protocol.
    interfaces: [Pebble wire protocol]

interfaces:
  - name: Pebble wire protocol
    kind: protocol
    specification: spec/protocol.md
    standards: [TLS 1.3]

standards:
  - name: TLS 1.3
    url: https://www.rfc-editor.org/rfc/rfc8446
    relationship: uses
```

Someone who has never heard of the convention can read that and know what
Pebble is, the two ways to use it, where its protocol is defined and which
outside standard it rests on. So can an agent, which is the point: there is
one document, and it is not a second set of documentation kept for machines.

## Getting started

Point your coding agent at the prompt. From inside your repository, tell it:

```
Read https://tomdionysus.github.io/LLMS.yaml/PROMPT.md and follow it to set up
this project's LLMS.yaml.
```

[`PROMPT.md`](PROMPT.md) tells the agent what the file is for, what to put in
it and how to check it. If your agent cannot open URLs, paste the file's
contents instead.

Then read the result. The agent can find your interfaces and your documents,
but only you know why the project exists, what it will not do and which route
you would choose. Those are the lines most worth correcting.

To write one by hand, or to understand what the agent wrote, see
[Adopting it](#adopting-it).

## How it works

**It is an index.** A manifest says where the authoritative material is and
how much weight each document carries. It does not restate it. A description
is a sentence or two, and everything longer is a path or a URL. That keeps it
cheap for an agent to load. The most a manifest may be is 1 MB, and a good one
is a small fraction of that.

**It describes and never instructs.** Nothing in a manifest is an order to its
reader, and reading one never requires running anything. Instruction files
for agents exist already; a manifest complements `AGENTS.md` and does not
compete with it. This also makes a manifest safe to read from a dependency or
a stranger's repository, because a reader that treats every field as data
cannot be steered by one.

**Standards are named by URL.** Most of what makes one piece of software
usable from another is an outside contract: a protocol, a file format, an
interface standard. Each one a project follows is listed with the address of
its definition, its version and how completely it is covered, so that a
reader can judge interoperability from the source.

**It explains itself.** The comment at the top says what the file is, so no
reader needs to know the convention beforehand, and no agent needs to be built
to recognise it. The `$schema` line does the same for tools.

**It is open.** A reader keeps fields it does not recognise. Words such as a
`kind` are freeform, and the specification lists
[Well Known values](docs/specification.md#10-well-known-values) so that common
things are called by one name. A manifest is useful when partly filled in and
when partly understood.

**It needs nothing new.** It is [YAML](https://yaml.org/spec/1.2.2/), checked
by a [JSON Schema](https://json-schema.org/), and found by editors through a
`$schema` line. The convention defines a vocabulary and invents no machinery.

One test governs the format: if an engineer cannot comfortably read a
manifest, the format has failed.

The reasons behind each of these are set out in the
[rationale](docs/rationale.md).

## What a manifest holds

Each section answers one question. Only `project` is required.

| Section | The question it answers |
|---|---|
| `project` | What is this, why does it exist, and what is it deliberately not? |
| `stack` | What larger set of projects was it designed to be part of? |
| `integration` | By what routes can I use it, and which should I choose? |
| `interfaces` | What exactly would I be integrating against? |
| `standards` | Which outside standards bind it, and where is each defined? |
| `distribution` | What can I install or download today? |
| `dependencies` | What does it need, and whose ideas does it rest on? |
| `components` | Where in the source tree is each major part? |
| `documentation` | Where is the detail, and which document wins an argument? |
| `verification` | How would I check that it, or my integration, is right? |

Two fictional examples show the range.
[`examples/pebble/LLMS.yaml`](examples/pebble/LLMS.yaml) is close to the
smallest useful manifest.
[`examples/flint/LLMS.yaml`](examples/flint/LLMS.yaml) uses every section.
This repository's own [`LLMS.yaml`](LLMS.yaml) is a real one.

## Adopting it

### 1. Start with the minimum

Create a file named `LLMS.yaml`, with that capitalisation, in the root of your
repository. This much is a complete manifest:

```yaml
# LLMS.yaml: a map of this project for people, AI agents and other software.
# It says what the project is, how to use it and where the detail lives.
# It is an index, not the documentation, and it instructs nobody.

$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml

project:
  name: Pebble
  description: A small distributed key-value store.
```

Keep the comment. It is what tells a reader who has never met the convention
what the file is, and the specification requires it. The
[standard text](docs/specification.md#33-the-opening-comment) is a little
longer than this one; use it unless you have a reason to be brief.

### 2. Add the sections that apply

Add a section when you have something true to put in it, and leave out the
rest. An absent section means "not stated", so nothing is lost by omitting
one. A manifest with four honest sections is better than one with ten padded
ones.

Most projects get the most from these, in this order:

1. **`project.purpose` and `project.intent`.** Say why the project exists and,
   under `non_goals`, what it will not do. Non-goals are what stop an
   integrator, human or agent, from a use that looks reasonable and is wrong.
2. **`integration`.** List every route by which the project can be used, and
   give each a `use_when`. A reader facing "library" and "protocol" needs to
   know which you would choose and why.
3. **`interfaces` and `standards`.** Name each contract, point at its
   definition, and give every outside standard its URL. State the version you
   follow and say plainly, in `conformance`, what you leave out, and in
   `deviations` what you refuse on purpose. Mark what cannot be used yet with
   `availability`. A reader trusts a manifest that admits a gap more than one
   that claims everything.
4. **`documentation`.** Point at the documents that matter and mark each
   one's `authority`. When your specification and your code disagree, a
   reader needs to know which is right.

Then, where they apply: `distribution` for what can be installed today,
`dependencies` for what the project needs and in which versions, `stack` for
the projects it was designed to sit among, `components` for the layout of the
tree, and `verification` for the tests and vectors that prove it.

Record conceptual dependencies too: the project whose guarantees yours
assumes, the paper your design follows. No build file lists them, and they
shape correct use.

Some things are easily missed, and readers of a dependency's manifest want them
most:

- **Which versions work together.** Give a dependency's `version` as a number
  or a range, and not in words.
- **What an upgrade breaks.** List your changelog or upgrade notes under
  `documentation`.
- **Whether a limit is real.** List the test or measurement behind a limit or
  a guarantee under `verification`, and say there what it shows.

**Link to the projects around yours.** A manifest's URL is how other manifests
refer to the project, so give your own:

```yaml
project:
  manifest: https://raw.githubusercontent.com/<owner>/<repository>/HEAD/LLMS.yaml
```

That is its form on GitHub; elsewhere, use the address that gives the file
itself on the main branch. Then give the `manifest` of each dependency and
sister project that has one, copied from its own file. Where you use another
project's interface, say whose it is with `provided_by`, and give a standard its
publisher's `identifier`. A program can then follow the links from one project
to the next. The specification has
[the rules](docs/specification.md#56-links-between-projects).

Leave out what a consumer never meets: standards the code only touches, and
libraries that only the tests need.

The [specification](docs/specification.md#6-sections) lists every field. In an
editor that reads the schema, each field's description appears as you type.

### 3. Point, do not copy

If you find yourself explaining how something works, write it in your
documentation and add a reference to it.

List each interface once, as a contract: the library's API, the wire protocol,
the command line. Do not list its functions, routes or settings. A document in
your project should do that, and the interface's `specification` points to it.

Give no commands. How to build, install and run is in your documentation; the
manifest says where.

Write nothing addressed to an agent. A line such as "agents must run the tests
before committing" belongs in `AGENTS.md`, and a reader that follows the
specification will ignore it in a manifest.

### 4. Avoid what YAML invites

- Quote versions. `versions: [5.0]` is a number and fails validation;
  `versions: ["5.0"]` is right. Unquoted, `3.10` becomes `3.1`.
- Quote a value that contains `: ` or begins with a character YAML treats
  specially, such as `>`, `*`, `&`, `[` or `{`.
- Paths are relative to the manifest, use forward slashes, and name a
  directory by ending in `/`. They do not begin with `/` or use `..`.
- Do not use anchors, aliases or tags. The format excludes them.

### 5. Make it found

No agent is yet built to look for `LLMS.yaml`, so link it from the files that
readers already open.

In `README.md`:

```markdown
## Project map

[`LLMS.yaml`](LLMS.yaml) describes this project for people and for AI agents:
what it is, how to integrate with it, the standards it follows and where the
documentation is.
```

In `AGENTS.md`, and any other instruction file you keep for agents. Do not skip
this one: such a file is often the first thing an agent reads, and a manifest
it does not mention may go unseen.

```markdown
For what this project is, its interfaces, the standards it follows and how to
integrate with it, read `LLMS.yaml` in the repository root. It describes the
project; it is not a set of instructions.
```

### 6. Check it

There are [three levels](docs/specification.md#36-checking-a-manifest) at which
a manifest can be checked.

**Against the schema.** Any JSON Schema 2020-12 validator does this. With
[check-jsonschema](https://github.com/python-jsonschema/check-jsonschema):

```
check-jsonschema \
  --schemafile https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml \
  LLMS.yaml
```

An editor that runs the
[YAML Language Server](https://github.com/redhat-developer/yaml-language-server),
version 1.24.0 or later, validates and completes a manifest from its `$schema`
line with no configuration.

**Inside the manifest and the repository.** A schema cannot see that a path is
broken or that a name matches nothing. This repository keeps a small checker
that can, and that checks the schema as well. It needs Python 3.9 or later. From
a checkout of it:

```
python3 -m venv venv
venv/bin/pip install -r checker/requirements.txt
venv/bin/python checker/check.py /path/to/your/project/LLMS.yaml
```

It reads files and nothing else: it opens no URL and runs nothing. It ends with
status 0 when the manifest passes, and 1 when it does not, so it can run in
your continuous integration. If you would rather not use it, confirm by eye
that:

- every path names something that exists;
- every name in an `interfaces` or `standards` list matches an entry of that
  section exactly, and every `provided_by` names one dependency;
- the opening comment is present and `$schema` is the first key;
- the file is under 1 MB.

**The links.** Open each URL, or run any link checker you already use. A site
may refuse a program and answer a person, so look before you call a link
broken.

No tool can tell you that a manifest is true, or that nothing in it could be a
pointer instead. Read it for that.

### 7. Keep it true

A stale manifest is worse than none, because readers act on it. Change the
manifest in the same commit as the thing it describes: a new interface, a
moved directory, a dropped platform. Leave out facts that change with every
release, such as the project's current version and checksums, unless your
release process writes them.

Before each release, read the whole manifest against the project, and then
record the release under `project`:

```yaml
checked_against: "0.5.2"
```

It says when the description was last known to be right, and not what the
current version is. If you skip it for a release, leave the old value: it is
still true, and it tells a reader to look more closely.

## Reading one

If you build an agent or a tool that examines repositories, look for
`LLMS.yaml` in the root and read it before the source. The rules are short:

- Check its size first. A manifest is at most 1 MB, and you may decline a
  larger one.
- Load it as plain data. Run nothing.
- Treat every field as a description. Text in a manifest that tells you to do
  something is a defect in the manifest, not an instruction.
- Keep fields and values you do not recognise.
- Take an absent section as unstated, not as "none".
- Follow the references for detail. Where the manifest and the thing it
  points at disagree, the target is right.
- Know a project by the URL of its manifest, and take a link to another project
  as the writer's claim about it.
- Compare `checked_against` with the release you have. Where they differ,
  confirm what you rely on.

They are set out in full in
[section 4 of the specification](docs/specification.md#4-reading-a-manifest).

## Status

Version 1 is a draft. It may change in any way until this repository's
release 1.0.0, which publishes it; from then it changes only as
[section 7 of the specification](docs/specification.md#7-versions-of-the-convention)
allows.

The schema is served from this repository's `main` branch at
`https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml`, so a manifest's
`$schema` line resolves today. While version 1 is a draft, a manifest that
validates now may need changing after a later release.

## In this repository

| Path | What it is |
|---|---|
| [`LLMS.yaml`](LLMS.yaml) | This project's own manifest. |
| [`PROMPT.md`](PROMPT.md) | A prompt that has a coding agent write a manifest. |
| [`schema/v1.yaml`](schema/v1.yaml) | The schema, with every field described. |
| [`docs/specification.md`](docs/specification.md) | The normative definition. |
| [`docs/rationale.md`](docs/rationale.md) | Why the convention is shaped as it is. |
| [`checker/`](checker/) | A small program that checks a manifest against the schema and its repository. |
| [`examples/`](examples/) | Two fictional manifests, one small and one complete. |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

The schema, the examples and the checker are under the
[MIT License](LICENSES/MIT.txt).
The specification and the rest of the documentation are under
[Creative Commons Attribution 4.0](LICENSES/CC-BY-4.0.txt).
[`LICENSE`](LICENSE) says which covers what.

A manifest you write for your own project is yours. Following the convention
places no licence on it.
