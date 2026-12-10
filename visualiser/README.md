# The visualiser

Give it a repository that has an `LLMS.yaml`, and it draws the project and
everything the manifest names as panels of glass in a room. Small agents go out
along the lines to read the manifests of those projects in turn, so that you can
travel from one project to the next.

It is a web page with no server of its own. It reads public manifests from
GitHub, Bitbucket and any other address that lets web pages read it.

## Run it

You need Node.js 24 or later, and git.

It is drawn with [Tenkai](https://github.com/tomdionysus/tenkai), which is built
from its repository. From this directory:

```
git clone https://github.com/tomdionysus/tenkai ../build/tenkai
(cd ../build/tenkai && npm ci && npm pack)
npm install
npm install --no-save ../build/tenkai/tenkai-*.tgz
npm start
```

Then open http://127.0.0.1:8123/. `npm install` on its own removes Tenkai, so
run the line after it again whenever you use it.

## Use it

| To                              | Do this                                  |
| ------------------------------- | ---------------------------------------- |
| Open a project                  | Type its repository in the box           |
| Go to a project                 | Click its panel                          |
| Read about it, with its links   | Double-click its panel                   |
| Move                            | Drag                                     |
| Look from another side          | Drag with the right button               |
| Come closer or draw back        | Scroll                                   |
| See every project at once       | Press "See all"                          |
| Return to where you were        | The browser's "back", or the names below |

A frosted panel is a project whose manifest was not read. It says why if there
was one to look for. The address of the page holds what you opened, so it can be
kept or sent to someone.

## Change it

`npm test` runs the tests and `npm run typecheck` checks the types. `src/` holds
the parts that need no browser, `src/adapters/` those that do, and `src/main.ts`
joins them.

## Licence

The source here is under the MIT licence. Tenkai is under the GPL, version 3 or
later, so a built copy that contains it is under the GPL too.
