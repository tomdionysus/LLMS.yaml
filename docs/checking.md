# Checking a manifest

There are [three levels](specification.md#36-checking-a-manifest) of checking.
The first is enough to start with.

## Against the schema

Any JSON Schema 2020-12 validator does this. With
[check-jsonschema](https://github.com/python-jsonschema/check-jsonschema):

```
check-jsonschema \
  --schemafile https://tomdionysus.github.io/LLMS.yaml/schema/v1.yaml \
  LLMS.yaml
```

An editor that runs the [YAML Language Server][yls], version 1.24.0 or later,
validates and completes a manifest from its `$schema` line with no
configuration.

[yls]: https://github.com/redhat-developer/yaml-language-server

## Against the repository

A schema cannot see that a path is broken or that a name matches nothing. The
[checker](../checker/) in this repository can, and it checks the schema as well.
It needs Python 3.9 or later. From a checkout of this repository:

```
python3 -m venv venv
venv/bin/pip install -r checker/requirements.txt
venv/bin/python checker/check.py /path/to/your/project/LLMS.yaml
```

It opens no URL and runs nothing from your project, not even a `check` command
under `verification`. It ends with status 0 when the manifest passes and 1 when
it does not, so it can run in continuous integration.

It also notes each field that the schema does not define, as it may be a
misspelling. Such a field is allowed, so the manifest still passes. Begin the
name of a field of your own with `x-`, and it is not noted.

Without it, confirm by eye that:

- every path names something that exists;
- every name in an `interfaces` or `standards` list, under `verification` as
  well, matches an entry of that section exactly, and every `provided_by` names
  one dependency;
- the opening comment is present and `$schema` is the first key;
- the file is under 1 MB.

## Keeping it current

A manifest goes stale when what it points at changes and it does not. With
`--stale`, the checker asks git which documents marked `normative` have changed,
in a later commit or in the working tree, since the manifest last did, and
notes each one. It only reads. The note goes away when the manifest is next
changed, so read the document and the manifest together before you change it.

A hook can run it before each commit, with whatever checks the project already
has for its evidence. This one, saved as `.git/hooks/pre-commit` and made
executable, runs the checker and each `check` command the project wants run
before a commit:

```
#!/bin/sh
set -e
checker=$HOME/src/LLMS.yaml
"$checker/venv/bin/python" "$checker/checker/check.py" --stale LLMS.yaml
make contracts
```

`checker` is where the checkout of this repository is. Write the commands
yourself: a hook should never run what a manifest says because it says it.

## The links

Open each URL, or run any link checker you already use. A site may refuse a
program and answer a person, so look before you call a link broken.

## What no tool can check

That the manifest is true, and that nothing in it could be a link instead. Read
it for that.
