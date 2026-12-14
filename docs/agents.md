# Working with an agent

The easiest way to get an `LLMS.yaml` is to have a coding agent write it. The
agent does the reading and the typing, and you supply what only you know.

## Create it

Open your project in your agent and say:

```
Read https://tomdionysus.github.io/LLMS.yaml/PROMPT.md and follow it to set up
this project's LLMS.yaml.
```

[`PROMPT.md`](../PROMPT.md) is plain text, so you can read it first. It tells
the agent what the file is for, what to put in it, what to leave out and how to
check it. It also tells the agent to commit nothing unless you ask.

If your agent cannot open URLs, give it the contents of three files instead:
[`PROMPT.md`](../PROMPT.md), the [specification](specification.md) and the
[full example](../examples/flint/LLMS.yaml).

## Review it

The agent can find your interfaces and your documents. It cannot know your
intentions, so it finishes with a report of what it left out and what it needs
to ask you. Look hardest at these:

- **`purpose`**: why the project exists.
- **`non_goals`**: what it will deliberately never do. This is what stops
  somebody's agent from using it for the wrong thing.
- **`use_when`**: which way of using the project you would choose, and when.
- **Anything you would not have said.** If a line is wrong, vague or padding,
  delete it. A short true file is better than a long one: the prompt asks for
  about 150 lines, and for a reason if the file passes 300.

## Help other agents find it

Agents do not look for `LLMS.yaml` by themselves yet. The prompt has your agent
link the file from your `README.md` and, if you have one, your `AGENTS.md`. If
you keep another instruction file for agents, check that it has the link too.
The wording is in [Writing a manifest](writing.md#make-it-found).

## Keep it current

Say the same thing again. The prompt tells the agent to update a file that is
already there.

To make it a habit, put this in your `AGENTS.md`:

```markdown
When a change alters what `LLMS.yaml` describes, update `LLMS.yaml` in the same
commit. At each release, set its `version` to that release. Before it, compare
the whole file with the project, and then set `checked_against` to it too.
```

The checker's `--stale` option, run by hand or from a hook, notes the normative
documents that have changed since the manifest last did. See
[Keeping it current](checking.md#keeping-it-current).
