# Rationale

Why LLMS.yaml is shaped as it is. The [specification](specification.md) says
what the rules are; this document gives the reasons, so that a proposed change
can be weighed against them.

## The gap it fills

A repository already has files for particular readers. A README introduces the
project to a person. `AGENTS.md` and its relatives tell a coding agent how to
work inside the tree. A package manifest tells a build tool what to fetch.

None of them answers, in a form a program can use, the questions of someone
arriving from outside: what is this, why does it exist, by what routes can I
use it, which standards does it speak, what can I install, and what else does
it belong with. A person pieces the answers together from the README, the
directory listing and the source. An agent does the same, slowly, and guesses
where the pieces are missing.

LLMS.yaml puts those answers in one small file with a fixed place and a known
shape.

## One file for people and machines

The format is held to a single test: if an engineer cannot comfortably read a
manifest, the format has failed.

Documentation written only for machines drifts, because nobody reads it and
nobody notices when it is wrong. A file that a maintainer reads and finds
useful is a file that gets corrected. So a manifest is a good project index
that also happens to be structured, and never a machine interface bolted onto
a repository. Flat lists, plain field names and short prose all follow from
this.

## An index, not a copy

A manifest says where the authoritative material is and how much weight it
carries. It does not restate it. Copied facts go stale in two places; a
pointer goes stale in one, and a broken path is easy to detect.

This is also why a manifest stays small enough to read in one sitting, and why
it gives no build or install commands. Those live in the documentation it
points at.

Size matters more to an agent than to a person, because an agent pays for the
whole file before it knows which part it needs. A complete list of a library's
functions is useful to the few readers who chose that library, and a cost to
all the others. Behind a pointer, only the readers who want it load it. The
format therefore sets a maximum size, so that a reader can refuse a file that
is plainly not an index. The pointers are what keep a manifest small; the
maximum only bounds the worst case.

## How old a description is

A manifest leaves out most of what changes with every release, because a stale
fact misleads. `version` is the exception. It is the first thing a person asks
about a project, and a reader with only the file, or a tool that draws many
projects together, has nowhere else to find it. It is one line, and a release
already changes the version somewhere, so it changes there too.

A reader also needs to know how old the rest of the description is, and
`version` does not say: a release can be made without anybody reading the
manifest. `checked_against` answers it. It records something that happened, that
somebody compared the manifest with that release, so it does not become false
when the next release is made. Where the two differ, the description may be
behind the project.

## Description, not instruction

A manifest describes a project. It gives no orders to its reader and grants no
permissions.

The line is drawn firmly for two reasons. The first is safety: a file that
agents are taught to obey is a place to plant instructions, and a manifest may
be read from a dependency, a fork or a stranger's repository. A reader that
treats every field as data cannot be steered by one. The second is clarity:
instruction files for agents exist already and do that job. LLMS.yaml
complements `AGENTS.md` and does not compete with it.

For the same reasons, reading a manifest never requires running anything, and
the YAML is restricted to plain data. The one command a manifest may hold,
`check`, records how the project checks its own evidence. It is a fact about the
project like any other, and the specification forbids a reader to run it
because it read it.

## Standards as first-class entries

Most of what makes one piece of software usable from another is an outside
contract: a protocol, a file format, an interface standard. A reader deciding
whether two systems interoperate needs to know exactly which standard, which
version, which role and where the definition is. Given that, it can go to the
source and need not rely on the project's own summary.

So standards have their own section, each entry carries the URL of its
definition as a required field, and interfaces name the standards that govern
them. A project that merely says "speaks MQTT" in its README leaves the reader
to find out which MQTT and how much of it.

## Evidence beside the interfaces

A claim that an interface behaves as described is worth more with its proof
beside it. Tests, contracts with proof obligations and machine-checked proofs
are listed under `verification`, and each names the interfaces it covers, the
identifiers of what it proves, the tools that check it and the command that
does. A reader can then go from an interface to its evidence, and a tool can
show which links between projects are backed by something checked.

All of it stays in the one section, whatever the kind of evidence, so a new
kind of proof needs a new word and no new field.

## Intent beside description

A description says what a project does. Intent says what it is trying to
achieve and what it has ruled out. The second prevents the integration that
looks sensible and cuts against the design: using a network substrate as a
database because it happens to replicate state. Non-goals are in the format
because they are the cheapest way to prevent that mistake.

## Real and conceptual dependencies

A build file lists what must be linked. It cannot say that a project was
designed around another's guarantees, or that it follows a published design
without sharing a line of code. Those ties shape correct use as much as a
linked library does, so a manifest records them, marked `conceptual`, beside
the real ones.

A dependency entry keeps three questions apart: what the thing is, how real
the dependency is, and when it is needed. A single "type" field that mixes
them cannot say that a library is optional at run time.

Membership of a stack is kept apart from dependency for the same reason.
Sister projects are part of how a project is understood even when it needs
none of them.

## Links between projects

A project is rarely read alone. Its reader wants to know what it stands on, what
speaks to it and which version of each works with which, and the answers are in
other projects' manifests. Names cannot join them up, because two projects may
share a name and one may be spelt in two ways.

So a project is identified by the URL of its manifest. It needs no registry and
nobody's permission, and a program that has the identity can fetch the
description. Its cost is that a URL can change, so the specification says what a
project does when it moves, and what a reader checks before it believes a file
that claims to be somewhere else.

Each link is stated once, by the project that depends. A project cannot keep a
true list of its users, and a reader who holds many manifests can work it out.

## Open by design

A reader keeps what it does not recognise, and every word that classifies
something is freeform. A manifest is useful when partly filled in and when
partly understood, and a project with something unusual to say is able to say
it.

Agents make this practical in a way it was not for earlier formats. A program
needs a closed vocabulary; an agent reads `kind: carrier-pigeon` and
understands it. The Well Known values exist so that tools can offer completion
and so that common things are spelled one way, not to forbid the uncommon.

Names beginning with `x-` are reserved for projects, so that a project's own
field can never collide with a later version of the convention.

## It explains itself

Every manifest opens with a comment saying what the file is and how to read
it. No agent is yet built to recognise the convention, and none needs to be: a
reader that opens the file learns what it is from the first lines. A
convention that explains itself at the point of use spreads without anyone's
permission.

The schema line does the same for tools. Each field's description in the
schema is its documentation, shown by an editor on hover.

## The name

`LLMS.yaml` is short, it suggests its audience, and it sits beside the
established [`llms.txt`](https://llmstxt.org/). A longer name could say more
and would be clumsier; the opening comment carries the meaning that the name
cannot.

The capitals are deliberate. `LICENSE`, `README.md` and `CONTRIBUTING.md` are
written in capitals because they are meant to be noticed and have a function.
A lower-case `llms.yaml` would read as incidental configuration.

## Existing machinery only

The convention defines a vocabulary and its meaning. It invents no syntax and
no schema language, and it needs no tooling of its own.

- **YAML**, because a person reads and writes it without effort, it carries
  comments, and every language has a parser.
- **JSON Schema 2020-12**, because it is the standard way to describe such a
  document and validators for it exist everywhere. The schema is itself
  written in YAML, so the whole chain reads alike.
- **A top-level `$schema` key**, because editors already use it to find a
  schema, and because it puts the version of the convention in the manifest
  with no second field.

A schema cannot say that a path exists or that two names match. The
specification defines that as a second level of checking, so that anyone can
write a program for it, and this repository keeps a small one. A manifest
needs neither it nor any other program to be written or read.

The schema's URL carries its version, and a published version never changes
meaning. A manifest written today reads the same in ten years.

## What it is not

- **Not `AGENTS.md`.** That file instructs an agent working in the repository.
  A manifest describes the project to anyone.
- **Not `llms.txt`.** That file guides a model around a website's content, in
  Markdown. A manifest describes a software project, in structured form.
- **Not a package manifest.** It resolves nothing and installs nothing; the
  build files remain the authority on exact dependencies.
- **Not a bill of materials.** It lists what a reader needs to know, not every
  component that ships.
- **Not a citation or catalogue record.** It carries only as much identity as
  integration needs.
