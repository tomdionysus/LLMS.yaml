# The visualiser

A page that shows projects as a graph built from their manifests, and lets a
person travel across them. It lives in `visualiser/`.

## Where it stands (2026-12-11)

Released in 0.8.0, and again in 0.9.0. It draws, and the Maintainer has
approved the look and the movement. Opened on Lir, it reads the published
manifests online and shows the stack by day and by night, with lines, agents,
the detail, the trail and the box for repositories.

Added since, at the Maintainer's word: a list of the loaded projects, each with
"Remove", and "Remove all"; an `LLMS.yaml` dropped on the page is drawn; the
button that opened Lir is gone; projects with no manifest are gold, with their
README, description or picture; "BLOCKED" in red for a site that refuses; and a
button to its site on every detail. `npm run typecheck` is clean
and `npm test` passes 67 tests, the inversion of control check among them. Seen
by night, by day and at phone width, and with a README's picture, from a clean
`npm ci`, under the policy it will have in public.

What is where, in `visualiser/`: `src/stage.ts` holds all that moves and draws
nothing; `src/visit.ts` holds what the person opened and where they have been;
`src/frame.ts` finds the clearest place to look from;
`src/look.ts` the colours; `src/about.ts` what a README or a page says;
`src/adapters/` the WebGL picture, the writing on the panels, the page and the
web; `src/main.ts` is the root; `page/` the HTML and CSS.

The engine is Tenkai (https://github.com/tomdionysus/tenkai), GPL-3.0-or-later.
`package.json` names its release 0.5.0 on GitHub, whose sum the lock file holds,
so `npm install` is enough.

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
- Every panel holds still once it hangs; the layout is
  flattened, because screens are wide.
- The view turns to where the panels hide one another least, until the person
  moves it themselves.
- Agents are amber, projects with a manifest are blue and those without are a
  pale gold, so that they stand out by day and by night.

Since 0.8.0, at the Maintainer's word:

- A "Distance" slider, because complex graphs look cluttered. It sets how far
  apart the panels hang, as many times as far as they settle. Their size
  and the shape of the graph stay as they are, so nothing has to settle again.
  The view follows, and a view that the person moved keeps what it shows.
- The reflections in the floor are half as strong, and a switch turns them off.
- An entry with no address is taken for the project of the same name elsewhere
  in the same manifest, so that it does not hang twice. Names are not matched
  between manifests, where one name may be two projects.

My choice: at phone width both controls sit at the foot of the page. They began
afresh on each visit until the ruling on settings below.

Also since 0.8.0 (the Maintainer, 2026-12-11):

- "Default should be dark mode, and avoid the flash at the start." The page
  begins by night whatever the system prefers. The HTML, the style and the
  `color-scheme` all start dark, and the welcome stays hidden until the page
  knows that nothing is loaded.
- "Store the loaded modules in LocalStorage." `src/adapters/store.ts` keeps it
  and `src/visit.ts` says what: every loaded project, what was taken out, the
  focus, and the text of dropped files, as they can be read nowhere else.
  Manifests from the web are fetched again, so they are never out of date. A
  link that somebody sent comes before what was kept, and "Remove all" clears
  it.
- "Some subtle animation in the links, to show direction." Faint
  light runs along each line from the project that names another to the one it
  names. This replaces, for the lines only, the rule that nothing moves for
  show. It stands still for a person who asks for reduced motion. The page
  draws about 30 times a second while only these lights move.

Put live on 2026-12-11, from 888bf6b: the browser keeps Day or Night, Distance,
Reflections and Animations between visits, as the Maintainer ruled.
`src/settings.ts` keeps only what the person chose, so a first visit is dark,
and animations follow the system until the switch is used. A later change of
the system's own motion setting comes before the switch. The script holds back
the first picture (`blocking="render"`), so that a page kept in day mode does
not begin dark; a browser without that feature may show a dark moment first.

Added and put live on 2026-12-11 (the Maintainer's words, then what was done):

- "Stop the 'swim' effect when new panels are added through discovery, it's
  distracting." A panel that hangs stays where it is. `src/layout.ts` works out
  the place of a new one at once, around those that already hang, and it fades
  in there. Height is bounded, so the floor stays still too. A project that was
  only opened, and is neither read nor linked, hangs once its answer is in, as
  its place is not known before. The view turns by itself when the focus has
  been read, and not at each discovery.
- "I should be able to send someone a link to the visualiser host with a repo
  embedded as a query param and it loads it." `?repo=owner/name`, or anything
  else the box takes, and more than one if repeated. It comes before what was
  kept. The page's address then becomes the usual one, without the query, so
  that "Remove all" and a reload do not bring it back.
- "The range of the distance needs to be more - the default should be the
  maximum current, and it should be able to go a lot wider." The slider begins
  in its middle at 3, the old maximum, and goes from 0.6 to 15. Each step
  multiplies, so that both halves are useful.
- "The initial repo should take up 1/3rd of the screen, and avoid any repo card
  opening in front of it." The focus takes a third of the width, or of the
  height where that is larger, whichever project it is. So what is beside it
  need no longer all be in view; "See all" is for that. A new panel is hung
  behind the focus as the viewer sees it, and the view turns away from any
  older one that is in front.
- "Put a back button on the sidebar when the user has clicked through from
  another project on screen. Forward, too, like a mini browser stack." The
  buttons are the browser's own back and forward, named for where they lead.
  After a reload they begin again, and the browser's own still work.
- "Add an animations switch that stops the directional animation too." It stops
  every movement that the page makes by itself, and starts off for a person
  whose system asks for less motion.

The page at `https://tomcully.com/llms/` is the build in `build/llms-prod-6/`,
made from `develop` at e6d5dc0, and its served files have the sums.
To update it, give the session that keeps tomcully.com a new directory and its
sums, then compare the served files with them. The policy it is served under:
`default-src 'none'; script-src 'self'; style-src 'self'; img-src data:;
connect-src https:; base-uri 'none'; form-action 'none'; frame-ancestors
'none'`.

Put live on 2026-12-11 too: "Each project in the right sidebar needs a share
icon link, and there should be another to the right of the main Open button,
which copies a link to the current domain and that project into the clipboard."
The one beside "Open" shares what is typed, or else the project in view. A
project that a link cannot open, because it has no repository or manifest
address, has no icon. If the browser does not allow the copy, the page shows the
link instead.

Every link to the page is written `https://tomcully.com/llms/`, with the slash
before any query. Without it the site's redirect drops the query, and the
Maintainer ruled that such a link is wrong and the redirect stays.

Known: a page opened at an address whose focus is not yet read starts at
what was opened, and not at that focus.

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
- It is served at `https://tomcully.com/llms/`, so it needs no new name or
  certificate.
- A project with no `LLMS.yaml` has another colour, and shows its README, or a
  picture or description from its URL.
- The version that a project's manifest gives is shown, on the panel and in the
  detail. The detail also gives the release the manifest was last checked
  against, if that is another.
- A site that does not allow reading says "BLOCKED" in red: small, but obvious.
- Every detail lets a person go to the project's site.

## Proposed by this session

- **What is said of a project without a manifest** comes from the first of these
  that has anything: the README beside where the manifest would be, the
  repository's description, its web page, the manifest that names it. The panel
  says which. Of a README, the first paragraph that names the project is used,
  since announcements often come first. All of it is shown as text.
- **"BLOCKED" is said only of a site that answers.** A browser does not tell a
  refusal from a site that is down, so the page asks again in the way that
  allows no reading, and only an answer to that counts. No proxy is used, as it
  would be a third party.
- **A project with no address at all**, such as a concept, has nowhere to go,
  and its detail says so.

- **Day is the film's white room; night is the same room with the light off.**
  One scene and two sets of colours, with a slow change between them.
- **A node is a glass panel** with the project's name and kind. Focused, it
  turns to the viewer. A project without a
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
