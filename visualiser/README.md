# The visualiser

Give it a repository that has an `LLMS.yaml`, and it draws the project and
everything the manifest names as panels of glass in a room. Small agents go out
along the lines to read the manifests of those projects in turn, so that you can
travel from one project to the next.

It is a web page with no server of its own. It reads public manifests from
GitHub, Bitbucket and any other address that lets web pages read it.

## Run it

You need Node.js 24 or later. From this directory:

```
npm install
npm start
```

Then open http://127.0.0.1:8123/. It is drawn with
[Tenkai](https://github.com/tomdionysus/tenkai), which `npm install` fetches
from its release on GitHub.

## Use it

| To                              | Do this                                  |
| ------------------------------- | ---------------------------------------- |
| Open a project                  | Type its repository in the box           |
| Open a file of your own         | Drop an `LLMS.yaml` on the page          |
| Go to a project                 | Click its panel                          |
| Read about it, with its links   | Double-click its panel                   |
| Move                            | Drag                                     |
| Look from another side          | Drag with the right button               |
| Come closer or draw back        | Scroll                                   |
| See every project at once       | Press "See all"                          |
| Stop everything that moves      | Switch "Animations" off                  |
| Open out a crowded graph        | Move the "Distance" slider to the right  |
| Have a plain floor              | Turn "Reflections" off                   |
| Return to where you were        | Press "Back", in the detail or browser   |
| Send someone a project          | Press the share icon beside it           |
| Take a project out              | Press "Remove" beside it in the list     |
| Take everything out             | Press "Remove all"                       |

The list holds what you opened and every project whose manifest was read.
Removing one also takes out what only it named. It stays out until you open it
again, and the browser's "back" undoes a removal.

A line joins two projects when one names the other. The light that runs along it
goes from the one that names to the one that is named, and stands still if you
switch "Animations" off. They start off if your system is set to reduce motion.

A blue panel is a project with an `LLMS.yaml`, and gives its version if the
manifest does. A gold one has none: the panel then shows what its README says,
or else its repository's description, its web page's, or what the manifest that
names it says of it, and says which. A picture is shown if there is one.
"BLOCKED" in red means that the project's site answers but does not let other
pages read it. The detail of every project that has an address has a button that
goes there.

The share icon copies a link that opens a project. There is one beside each
project in the detail, and one beside "Open" for the project in view, or for
what you have typed. A project with no repository or manifest of its own has
none, as a link could not open it.

You can write such a link yourself. `?repo=` takes whatever the box does, and
more than one if you repeat it:

```
https://tomcully.com/llms/?repo=tomdionysus/lir
```

The address of the page also holds what you opened, so it can be kept or sent to
someone. The browser also keeps what is loaded, so it is there again on your
next visit. "Remove all" clears it. Day or Night, Distance, Reflections and
Animations stay as you set them.

A file that you drop is read and kept in your browser and sent nowhere, though
the page then fetches the manifests of the projects it names. It takes the place
of the project whose `manifest` or `repository` it gives. The page's address
does not hold what is in it, so a link that you send does not show it.

## Change it

`npm test` runs the tests and `npm run typecheck` checks the types. `src/` holds
the parts that need no browser, `src/adapters/` those that do, and `src/main.ts`
joins them.

## Licence

The source here is under the MIT licence. Tenkai is under the GPL, version 3 or
later, so a built copy that contains it is under the GPL too.
