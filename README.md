# 4Decades landing page

A career is about 2,080 weeks. This page puts all of them on screen as 3D slabs shaped like the
bars in the 4Decades mark, lights up three, and asks for those.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static files in /out
npm run preview    # serves /out on http://localhost:4173
```

Next.js 16 (App Router), React 19, three.js, Lenis. No server code, no database, no tracking.

## The page, top to bottom

It is one long shot. The same 2,080 slabs are in every 3D scene, and most scenes turn into the next in full view.

| Section | File | What it does |
| --- | --- | --- |
| Hero | `components/Hero.tsx` | Two short lines, the pile, and four cards face down, each with its career's name on the back. Hover or tap one and it turns over to show the work |
| Advice | `components/Advice.tsx` | The pile sorts itself into four shelves (4 x 520) with the usual advice standing on them. One by one they stand up and push the old words off |
| Demo invite | `components/Demo.tsx` | A year on a board, 52 weeks across and 40 slabs high. It plays once, then follows the pointer. Links to `/demo` |
| 40 years | `components/Years.tsx` | The board tips over and is the 40-year field: the same 52 x 40. "40 years" becomes "4 Decades"; three weeks light up, numbered, with what each is for |
| Five steps | `components/Steps.tsx` | A staircase with the names still ahead printed on it, and a sample of each step. A swipe deck on phones |
| Four careers | `components/Careers.tsx` | One small decision per career, and the slabs answer it |
| Before and after | `components/Again.tsx`, `Fan.tsx` | Asks "which one?" again. The four cards stand in the shape of the mark, and the one you pick comes out |
| Advisors | `components/Advisors.tsx` | Cards in the career colours. Each photo has its own framing numbers, so every head is the same size |
| Founder, reviews | `components/Backed.tsx` | The slabs take their seats in a lecture hall round the founder: 80,000 learners over 2,080 slabs is about 40 each. Hands go up near the pointer |
| Price | `components/Price.tsx` | The pile makes itself into the price and the four cards turn over. The page lays out the boxes and the 3D lands on them |
| FAQ | `components/Faq.tsx` | Only questions the price section hasn't already answered |
| Finale | `components/Finale.tsx` | The slabs rebuild the mark, and the light behind it throws an arrow of light |

Lists and longer copy (careers, steps, advisors, reviews, FAQs) are in `lib/content.ts`, headlines in
`scripts/headlines.json` (see below), and one-off lines in the component that shows them.

The advisors, the price, the small print, the FAQ and the footer stand on the same five columns: `.five` in `app/globals.css`.
The footer slides over the end of the finale instead of pushing it away. It is `--foot` tall (same file), so if it grows, change that too.

## The slab world

`lib/world/` is plain three.js with no React in it.

- `formations.ts`: every arrangement of the 2,080 slabs, and the cameras that frame them.
- `shape.ts`: geometry the page needs too, so words and slabs agree. It doesn't load three.js.
- `engine.ts`: springs, lights, scroll position to scene. Drops resolution, then shadows, then itself, if a device can't keep up.
- `logo.ts`: the solid mark and the light it throws.
- `cards.ts`: the four playing cards in the hero and at the price. `lib/prints.ts` draws their backs and faces. The four pictures are one
  family: the same slabs measured (research), joined (banking), sheltered (wealth) and launched (venture).
- `figure.ts`: the outline of "₹6,999". If the price changes, this has to change too (the note in the file says how).
- `public/world/heap.bin`: the hero's pile, baked with a physics solver by `scripts/bake-heap.mjs`. Baking again gives a
  different pile, so look at the hero afterwards.

The canvas is not fixed to the screen. It sticks to the stretch of page its scene belongs to (`ride` in
`engine.ts`), so the browser moves the 3D and the copy together. Scenes fly into one another unless something
opaque fills the screen between them; then they cut behind it. That is why the reviews are at least one
screen tall: the lecture hall becomes the price's pile behind them.

Sections talk to it through attributes:

| Attribute | Meaning |
| --- | --- |
| `data-stop="field"` | which arrangement belongs to this stretch of page |
| `data-own` | this section paints its own colour under the 3D, so the edge scrolls by and nothing has to blend |
| `data-cover` | opaque, so the 3D can rest behind it (`"tall"`: only on phones) |
| `data-clear` | where the copy is, so subjects stay out of its way |
| `data-shelf`, `data-board`, `data-figure`, `data-hall` | boxes the page has laid out and the 3D has to land on exactly |

Two scenes wait for the page to say "now" (`world.cue`): the lecture hall and the price. Every scene has a clock of its own that starts
when its words arrive and keeps running, so nothing plays a second time when somebody scrolls back up. Only the mark at the end is built
again, once it has been out of sight. Real type is laid on slabs
in their own perspective by `lib/lay.ts` (the names on the stairs, the numbers on the three weeks).

When nothing has moved for a few seconds the 3D stops drawing. It also learns the screen's own refresh rate, so
a battery saver's 30 frames a second is not mistaken for a slow computer.

The 3D loads after the words have painted. Without WebGL all the words stay, the cards, the shelves, the board, the price and the
mark are drawn flat, and the other scenes are left out.
With "reduce motion" on, every pinned scene becomes an ordinary section. Windows under 560px tall (a phone on its
side, a zoomed-in laptop) get that same plain layout without the 3D, so nothing can end up out of reach.

### When things go wrong

- Window resized, phone turned, page reloaded: the reader stays in the same section (`lib/place.ts`). Pinned scenes are as long
  as the screen is tall, so every resize changes the length of the whole page.
- 3D data slow or stalled: after 3.5 seconds the flat cards show. If the 3D arrives later it takes over.
- Device too slow: resolution goes first, then shadows, then the 3D. Ten good seconds win the sharpness back, and a 3D scene that
  had to be put away is tried again twice, 20 seconds later.
- The browser takes the 3D away (phones do this to pages in the background): the flat page carries on, and the 3D comes back when it can.
- High contrast mode, no WebGL, a very short window: the flat page.

## Type that fits

Headlines use Archivo's width axis so that every line fills the same measure, from the first edge of ink to the last.
To change a headline, change it in `scripts/headlines.json` and run `npm run fit` (it needs `npm i -D playwright-core`
and Chrome). That rewrites `lib/fits.ts`, which the components read. A few headlines are set
in pieces, so their words have to be changed in a second place as well: the hero (`Hero.tsx`), the 40 years (`Years.tsx`), the price on
wide screens (`Price.tsx`) and the names of the careers (`fit` in `lib/content.ts`). On wide screens one size, `--head` in
`app/globals.css`, holds for nearly all of them.

## Moving it into the main app

1. Copy `components/`, `lib/`, `scripts/`, `public/world`, `public/fonts`, `public/img`, `public/share.png` and the rules in `app/globals.css`.
   From `app/layout.tsx`, take the metadata, the font preload and the small `boot` script in `<head>`: it decides, before anything is painted,
   how the page starts (moving, calm or flat), and shows the plain version if the rest of the code hasn't come after 7 seconds.
2. Render the contents of `app/page.tsx` in `(public)/page.tsx`.
3. Set `NEXT_PUBLIC_APP_ORIGIN=""` so links point at your own routes.
4. Remove `output: 'export'` from `next.config.ts`.

It needs `three`, `lenis` and the `@/` path alias, the window as the thing that scrolls, and no parent with `overflow` or a
`transform`. Two things to watch: file names such as `Nav`, `Footer` and `Hero` may clash with the app's own, and `globals.css`
resets buttons, links, lists and the page background, so scope it or load it on this route only.

## Needs a human eye before launch

- The tea company calls in `lib/content.ts` are new writing about real jobs. Each advisor should approve theirs.
- The samples for steps 4 and 5 use the student in the sample report (pages 1 to 3). The small table in step 3 and the share price on the demo's board are made up, and the board says so.
- "About ₹1,750 each" at the price is our own arithmetic (6,999 / 4). The live site never quotes a per-career price, so the founders should say yes to it.
- "FRM Charterholder" and "CFP Charterholder" are copied from the live About page. Only the CFA is a charter; the usual forms are "Certified FRM" and "CFP professional". Ask Utkarsh Jain, then change both pages.
- Worth stating somewhere, once the team confirms them: hours a week, who qualifies for a discount, who the reviewers are, how long the free demo takes, and a line for parents (sign-up asks under-18s for a guardian's agreement, and the sample report has a "For parents" box).
- The 12 sample report pages are stamped "DRAFT, placeholder reference group". Replace `public/img/report/`.
- The live page's real 30-second clip (step 2) needs your API, so this page shows an illustration in its place. Put the clip back once the page is inside the app.
- Jigar K Shah's photo is only 244 x 244. A larger one would match the others.
- Test on a mid-range Android inside Instagram's browser.
