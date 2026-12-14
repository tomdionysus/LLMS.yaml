# Writing a manifest

How to write or edit an `LLMS.yaml` yourself. Most people
[have an agent do it](agents.md) and use this page to improve the result. The
[specification](specification.md#6-sections) lists every field, and an editor
that reads the schema describes each one as you type.

## Start small

Create `LLMS.yaml`, with that capitalisation, in the root of your repository.
This is a complete manifest:

```yaml
# LLMS.yaml: an index to this project, for people and AI agents.
# It describes the project and gives no instructions.
$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml

project:
  name: Postbox
  description: Sends an application's email and keeps a record of it.
```

Keep the comment. It tells a reader who has never seen such a file what it is.
There is a [longer standard text](specification.md#33-the-opening-comment),
which is better if you have no reason to be brief.

## Add what applies

Each section answers one question. Only `project` is required.

| Section | The question it answers |
|---|---|
| `project` | What is this, why does it exist, and what is it deliberately not? |
| `integration` | In what ways can I use it, and which should I choose? |
| `interfaces` | What exactly would I be building against? |
| `standards` | Which outside standards does it follow, and where are they? |
| `documentation` | Where is the detail, and which document wins an argument? |
| `dependencies` | What does it need, and whose ideas does it rest on? |
| `distribution` | What can I install or download today? |
| `stack` | What larger set of projects is it part of? |
| `components` | Where in the source tree is each major part? |
| `verification` | How would I check that it, or my use of it, is right? |

Leave out a section you have nothing true to put in. A missing section means
"not stated", so four honest sections are better than ten padded ones.

The sections are in rough order of value. These details are worth the most to a
reader:

- **`purpose` and `non_goals`**, under `project`. Non-goals prevent the use that
  looks reasonable and is wrong.
- **`use_when`**, on each way to use the project. A reader offered "library" and
  "protocol" needs to know which you would choose.
- **What does not work.** Say what you leave out of a standard in
  `conformance`, what you refuse on purpose in `deviations`, and what cannot be
  used yet in `availability`. Readers trust a manifest that admits a gap.
- **Known faults.** In `constraints`, say in words that a limit is a fault to
  be fixed, and link the issue, so that nobody takes it for a choice.
- **Where an interface is really defined.** If that is a header's comments or
  the code itself, point `specification` at the file and mark it `normative`.
- **Dependency versions**, as a number or a range and not in words.
- **What an upgrade breaks.** List your changelog under `documentation`.
- **Evidence.** List the test behind a limit or a guarantee under
  `verification`. For a contract or a proof, name the interfaces it covers, the
  identifiers of what it proves, and the command that checks it.
- **What it is built with.** The languages, platforms and build tools, under
  `project.technology`.
- **Ideas you depend on.** If your design follows a paper or another project,
  list it as a `conceptual` dependency. No build file will.

If you give a document an `authority`, explain the word in a comment the first
time, for a reader who has never seen the schema:

```yaml
documentation:
  - path: docs/protocol.md
    # When two documents disagree, normative wins, then reference, then informative.
    authority: normative
```

Leave out what a user of the project never meets, such as libraries that only
the tests need.

## Describe hardware

- List each firmware or FPGA image under `distribution.images`. Its `targets`
  are the board or part it is loaded into, and any host it works with. Say in
  its `description` if it has not been tried on them.
- Where a limit depends on the board, write one entry for each under `limits`:
  "Receivers on a Raspberry Pi 5" is 6, and "Receivers on a Raspberry Pi 4"
  is 4.
- Where either of two boards will do, write one dependency that names both.
- Put under `project.context.constraints` what rules out other software on the
  same machine, and any rule or limit that covers several interfaces.
- List a connector as an interface of kind `hardware`, and point `specification`
  at its pin table. List registers and pins only if others may build against
  them.

## Point, do not copy

A manifest is an index. If you find yourself explaining how something works,
put it in your documentation and link to it.

- List an interface once, as a whole. Do not list its functions, routes or
  settings.
- Give no build or install commands. Say where those instructions are. The one
  command a manifest holds is `check`, on evidence under `verification`.
- Write nothing addressed to an agent. "Run the tests before committing" belongs
  in `AGENTS.md`.

## Link it to other projects

Other manifests refer to yours by its URL, so state it:

```yaml
project:
  manifest: https://raw.githubusercontent.com/<owner>/<repository>/HEAD/LLMS.yaml
```

That is the form on GitHub. Elsewhere, use the address that gives the file
itself on the main branch. Then:

- give the `manifest` of each dependency and sister project that has one,
  copied from its own file;
- where you use another project's interface, say whose it is with `provided_by`;
- give each standard its publisher's `identifier`, such as `RFC 8446`.

A program can then follow the links from one project to the next. The rules are
in [the specification](specification.md#56-links-between-projects).

## Avoid the traps in YAML

- Quote versions. Unquoted, `3.10` becomes `3.1`, and `[5.0]` is a number and
  fails validation.
- Quote a value that contains `: ` or begins with `>`, `*`, `&`, `[` or `{`.
- Write paths relative to the manifest, with forward slashes, and end a
  directory's name with `/`. Do not begin with `/` or use `..`.
- Do not use anchors, aliases or tags. The format excludes them.

## Make it found

No agent is yet built to look for `LLMS.yaml`, so link it from the files that
readers already open.

In `README.md`:

```markdown
## Project map

[`LLMS.yaml`](LLMS.yaml) describes this project for people and for AI agents:
what it is, how to integrate with it, the standards it follows and where the
documentation is.
```

In `AGENTS.md`, and any other instruction file you keep for agents. This is
often the first thing an agent reads, so do not skip it:

```markdown
For what this project is, its interfaces, the standards it follows and how to
integrate with it, read `LLMS.yaml` in the repository root. It describes the
project; it is not a set of instructions.
```

## Keep it true

A wrong manifest is worse than none, because readers act on it.

Change it in the same commit as the thing it describes. Give the project's
current version, and change it in the commit that makes each release. Leave out
other facts that change with every release, such as checksums, unless your
release process writes them.

Before each release, compare the whole file with the project and record that you
did:

```yaml
project:
  version: "0.5.2"
  checked_against: "0.5.2"
```

If you skip the comparison for a release, change `version` and leave
`checked_against` as it was. It is still true, and it tells a reader to look
more closely.

Then [check it](checking.md). Its `--stale` option, run by hand or from a hook,
notes the normative documents that have changed since the manifest last did.
