# LLMS.yaml

**One short file that tells AI agents, and people, what your project is and how
to use it.**

Someone's coding agent is about to use your project. It will skim the README,
list some directories, open a few source files and guess the rest. Sometimes it
guesses wrong.

`LLMS.yaml` gives it the answers instead: what this is, how to use it, what it
needs, and where the real documentation lives.

## You don't have to write it

Your agent does. Open your project in any coding agent that can read a URL, and
say:

```
Read https://tomdionysus.github.io/LLMS.yaml/PROMPT.md and follow it to set up
this project's LLMS.yaml.
```

It reads your repository, writes the file, and asks you what it could not work
out. You check the result, correct it and commit it.

To bring the file up to date later, say the same thing again.
[More on working with an agent](docs/agents.md)

## What you get

A complete `LLMS.yaml` can be this small:

```yaml
# LLMS.yaml: an index to this project, for people and AI agents.
# It describes the project and gives no instructions.
$schema: https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml

project:
  name: Postbox
  version: "1.4.0"
  description: Sends an application's email and keeps a record of it.

dependencies:
  - name: PostgreSQL
    version: ">=16"
    description: Stores the messages and what became of them.
  - name: Redis
    version: ">=7"
    description: Holds the queue of messages waiting to be sent.

documentation:
  - README.md
  - docs/api.md
```

You can read that, and so can an agent. That is the whole idea.

Add more when it helps: the ways to use the project, the protocols it speaks,
the packages it publishes, what it will never do, and the tests and proofs
behind each interface. See a
[small example](examples/pebble/LLMS.yaml) and a
[full one](examples/flint/LLMS.yaml).

## See how projects fit together

The [visualiser](https://tomcully.com/llms/) draws a project from its
`LLMS.yaml`, then follows it to the projects it names. Give it a repository, or
drop your file on the page to see how yours looks. You can also
[run it yourself](visualiser/README.md).

## Is this one more thing to maintain?

Barely. It is mostly links to what you already have, so it changes only when
the project's shape does. There is nothing to install and nothing to run.

It does not replace your other files:

- `README.md` introduces the project to people.
- `AGENTS.md` tells an agent how to work **on** the project.
- `LLMS.yaml` tells anyone how to **use** it.

Agents do not look for `LLMS.yaml` by themselves yet, so your `README.md` and
`AGENTS.md` should each link to it. The prompt has your agent add those links.

## Find out more

| To | Read |
|---|---|
| Have an agent write it and keep it current | [Working with an agent](docs/agents.md) |
| Write or edit one yourself | [Writing a manifest](docs/writing.md) |
| Validate one, by hand or in CI | [Checking a manifest](docs/checking.md) |
| Build a tool or an agent that reads them | [Reading a manifest](docs/reading.md) |
| Look up a field | [Specification](docs/specification.md) |
| Know why it is like this | [Rationale](docs/rationale.md) |

## Status

The format is a draft, and it can still change before version 1.0.0. To suggest
a change, see [CONTRIBUTING.md](CONTRIBUTING.md). Those whose ideas shaped it
are in [CREDITS.md](CREDITS.md).

The schema, examples, checker and visualiser are under the
[MIT License](LICENSES/MIT.txt), and the documentation is under
[CC BY 4.0](LICENSES/CC-BY-4.0.txt). The `LLMS.yaml` you write is yours.
