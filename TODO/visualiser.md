# The visualiser

A page that shows projects as a graph built from their manifests, and lets a
person travel across them. It lives in `visualiser/`.

## Where it stands (2026-12-10)

Built, without any drawing, and uncommitted until there is one: finding a
manifest's address, fetching, reading, the graph, the crawl, the layout and the
view kept in the page's address. `npm run typecheck` is clean and `npm test`
passes 20 tests, the inversion of control check among them. From Lir's
repository alone it has read the published manifests online and marked the
absent ones.

The engine is Tenkai (https://github.com/tomdionysus/tenkai), GPL-3.0-or-later.
Its camera, pointer handling and panel picking are on its public `main`, from
commit ea2761e, and described in its `docs/api/OrbitCamera.md`. There is no npm
release and `dist/` is not in git: build it from a clone with `npm ci` and
`npm pack`. A demo in its working tree, `local/orbit-camera-demo/`, shows the
wiring. For a reduced-motion setting, `ease` and `coast` can be set to 0 at any
time; a tarball from before that commit gives NaN with `ease` at 0.

Next, in order:

1. The scene: the room by day and night, the panels, the lines and the agents,
   drawn through the engine and tried on this machine only. The Maintainer
   allows screenshots of the local page from a Chrome without a window, on an
   empty throwaway profile under `build/`, and judges the movement themselves.
2. The page: the box for repositories, the detail, the trail and the switch.
3. The README of `visualiser/`, and the licence of its directory in `LICENSE`.

A build that contains the engine is under the engine's licence, the GPL; the
visualiser's own source stays MIT.

## Decided by the Maintainer (2026-12-10)

- It is drawn with the Maintainer's own browser engine. Where the engine lacks
  something, the engine's own session is asked to add it. First it adds the
  camera, then it cuts and publishes a release, so that anyone can build the
  visualiser. Nothing that needs the engine is pushed before that.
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
