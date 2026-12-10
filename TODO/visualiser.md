# The visualiser

A page that shows projects as a graph built from their manifests, and lets a
person travel across them. It lives in `visualiser/`.

## Where it stands (2026-12-10)

It draws, and the Maintainer has approved the look and the movement. That first
version is committed on `develop` and not pushed. Opened on Lir, it reads the
published manifests online and shows the stack by day and by night, with lines,
agents, the detail, the trail and the box for repositories.

Since then, also on `develop` and not pushed, at the Maintainer's word: a list
of the loaded projects, each with "Remove", and "Remove all"; an `LLMS.yaml`
dropped on the page is drawn; and the button that opened Lir is gone. `npm run
typecheck` is clean and `npm test` passes 43 tests, the inversion of control
check among them.

What is where, in `visualiser/`: `src/stage.ts` holds all that moves and draws
nothing; `src/visit.ts` holds what the person opened and where they have been;
`src/frame.ts` finds the clearest place to look from;
`src/look.ts` the colours; `src/adapters/` the WebGL picture, the writing on
the panels, the page and the web; `src/main.ts` is the root; `page/` the HTML
and CSS.

The engine is Tenkai (https://github.com/tomdionysus/tenkai), GPL-3.0-or-later,
with no npm release. Installed straight from git it is empty, because it is
built only when packed. Until that changes the tarball comes from a clone:
`build/engine` at ea2761e, `npm ci`, `npm pack`, then in `visualiser/`
`npm i --no-save ../build/engine/tenkai-0.4.0.tgz`.

To look at it: `npm run build`, serve `visualiser/dist` on 127.0.0.1:8123 (from
a tool, with `build/venv/bin/python -m http.server`; esbuild's server stops
without a terminal). `build/shoot.ts` takes screenshots through a Chrome
without a window on an empty throwaway profile, as the Maintainer allowed; its
pictures have 1.5 pixels to each CSS pixel, and its clicks are in CSS pixels.
The Maintainer judges the movement themselves.

Choices made while drawing, for the Maintainer to overrule:

- An agent's journey takes at least about 1.7 seconds, and what it found shows
  when it lands. A fetch takes a tenth of a second, too short to see, and
  nothing moves merely for show.
- The panel's own words are drawn in the scene, so that they fade and overlap
  as glass does. The detail and its links are HTML, as ruled.
- The focus holds still and the rest settle around it; the layout is
  flattened, because screens are wide.
- The view turns to where the panels hide one another least, until the person
  moves it themselves.
- Agents are amber and all else is blue, so that they stand out by day and by
  night.

Next, in order:

1. Serve the built page at `llms.tomcully.com`, as the Maintainer asked, as a
   static root of the service that serves `tomcully.com`. This session supplies
   the built files with their sha256 and the Content-Security-Policy line the
   page needs, since a static root is otherwise served in a sandbox where no
   script runs. The session that keeps `tomcully.com` does the rest, and needs
   the Maintainer's word in its own session: the DNS name, the ECDSA
   certificate, the route and the files. The schema stays on GitHub Pages.
   The page was tried under this policy, and reads, draws and takes a dropped
   file: `default-src 'none'; script-src 'self'; style-src 'self';
   img-src data:; connect-src https:; base-uri 'none'; form-action 'none';
   frame-ancestors 'none'`.
2. The engine's session: a `prepare` script, so that npm can install the engine
   from its public repository. The Maintainer chose to have this before the
   visualiser is pushed. Asked; no answer yet.
3. This session, once that is public: name the engine in `package.json`,
   shorten the README, and try it from a fresh clone.
4. This session, before the release that carries it: name the visualiser in the
   root `README.md` and `LLMS.yaml`.

Known: a page opened at an address whose focus is not yet read starts at what
was opened, and not at that focus.

A build that contains the engine is under the engine's licence, the GPL; the
visualiser's own source stays MIT.

## Decided by the Maintainer (2026-12-10)

- It is drawn with the Maintainer's own browser engine. Where the engine lacks
  something, the engine's own session is asked to add it. First it adds the
  camera, then it cuts and publishes a release, so that anyone can build the
  visualiser. Nothing that needs the engine is pushed before that.
  The engine's session has since reported that the Maintainer asked for the
  public repository only, with no npm release. Anyone can then build it from a
  clone; whether that is enough to push is asked when there is a drawing.
- The visualiser's own code is under the MIT licence.
- The graph is written into the format first, as 0.7.0. The visualiser starts
  after it.
- It is in three dimensions, and it has to look fantastic. A flat first version
  was recommended and refused.
- The look is the construct of the Zion control room in the second Matrix film:
  a white space without walls, and translucent panels hanging in it. Movement
  is calm and smooth.
- A switch changes between day and night.
- Nodes are joined by lines. Background agents crawl the manifests online while
  the person looks, and they are seen doing it: they move along the lines.
- Drag to scroll, the wheel to zoom, a click to focus, a double click for
  detail.
- Detail is HTML text over the scene, so that it can be selected and its links
  followed.
- A person gives it repositories in the page, never on a command line or in a
  configuration file.
- It does not search for who uses a project. A person can go back to anywhere
  they have already been.
- `visualiser/` has a short README that says how to build and run it with Node.
- The first version can show the Tir stack.

- There is a list of the loaded projects. Each can be taken out on its own, or
  all at once.
- An `LLMS.yaml` can be dropped on the page.
- There is no example button on the first page.
- It is served at `llms.tomcully.com`, through the static site settings of
  `tomcully.com`.

## Proposed by this session

- **Day is the film's white room; night is the same room with the light off.**
  One scene and two sets of colours, with a slow change between them.
- **A node is a glass panel** with the project's name and kind. Focused, it
  turns to the viewer and its neighbours settle around it. A project without a
  manifest is a frosted panel: it has a name and leads nowhere.
- **An agent is one fetch.** It leaves the panel that named the project, travels
  the line while the request runs, and the far panel clears when the manifest
  has been read, or stays frosted when there is none. Nothing moves for show:
  what moves is work being done. A few run at once, and how far they go from
  the focus is limited.
- **One thing is one node.** Projects that use the same library meet at it. They
  are matched by repository, and otherwise by URL.
- **Back** is the browser's own back button, and the trail stays visible. The
  address holds the starting repositories and the focus, so a view can be sent
  as a link.
- **Loaded** means opened by the person or read by an agent. A project that is
  only named is on the screen and not in the list. Taking a project out takes
  out what only it named, and it stays out, whoever names it, until it is opened
  again: otherwise the next manifest would bring it back. The page's address
  holds what was taken out, so "back" undoes it and no confirmation is asked.
- **A dropped file is read in the page and sent nowhere.** It stands for the
  project whose `manifest` or `repository` it gives, so that a draft is seen
  among its neighbours; with neither, it stands alone.
- **Parts**, each behind a constructor and tested without a browser: finding a
  manifest's address from a repository's, fetching, reading YAML, the graph, the
  layout, the crawl. The engine draws the result. An inversion of control check
  is one of the tests.
- **A manifest is a stranger's text.** It is shown as text and never as HTML,
  only `https` links are followed or shown as links, the 1 MB limit is applied
  while reading, and a file that is not valid says so on its panel.

## What the stack gives it today

Asked without credentials on 2026-12-10:

- Every manifest of the stack gives its sisters' `repository` URLs, spelt alike,
  and none gives a `manifest` URL. For GitHub the manifest is then at
  `https://raw.githubusercontent.com/<owner>/<repository>/HEAD/LLMS.yaml`, which
  a page may read.
- On the default branch, Lir, Lugh, Kvasir and Ath have a manifest. Dannan,
  Dagda, Mimir, Louhi and Macha have none published, and the first two are what
  the others stand on. They show frosted until they publish.
- GitHub, GitHub Pages, Bitbucket and jsDelivr let a page read raw files. GitLab
  and Codeberg do not.

## First version

A person opens the page, gives it Lir's repository, and travels the stack.

Gate: from that one address every project the manifests name is on the screen,
each published manifest has been read, and the person can focus, open, go back
and change between day and night; the tests pass; and the Maintainer says it
looks fantastic.
