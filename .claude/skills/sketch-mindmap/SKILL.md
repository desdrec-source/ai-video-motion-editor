---
name: sketch-mindmap
description: Turns a video, clip or transcript into a hand-drawn style mind map PNG — a yellow centre box, thick tapered colour branches, short uppercase leaf labels and little doodles (stopwatch, thought clouds, buckets, ticks and crosses), with even padding and a community credit line. Use for "make a mind map of this video", "mind map the process I talk about", "a sketchnote / visual summary for Skool", or to redo or restyle an existing map in tools/mindmap/maps/. Renders a 4000x2800 PNG and checks that no labels touch.
---

# Sketch mind map

One idea per map, drawn as a hand-drawn colourful mind map: the **process the speaker teaches**,
not a summary of everything said. The worked example is `tools/mindmap/maps/3-week-window.js`
(the "3 weeks to first sale" Q&A answer). Read it before writing a new map: it is the fastest
way to learn the helpers.

```
tools/mindmap/
  engine.html          drawing engine: branches, labels, doodles, padding, credit (don't fork it per map)
  render.js            render + spacing check:  node tools/mindmap/render.js <map.js> <out.png> [--scale 2]
  maps/<name>.js       one file per mind map: just the layout
  fonts/               Patrick Hand (OFL) + Permanent Marker (Apache 2.0)
```

## 1. Find the process (before drawing anything)

From the transcript (`videos/<project>/work/…` or a clip's words), write the map as a tree first and
show it to the user:

- **Centre:** the idea's name in 2 short lines + a one-line "from → to" subtitle (`new member → buyer`).
- **4–6 branches**, each a step or principle in the speaker's own words, **≤ 20 characters**
  (`THE CLOCK STARTS`, `NO TIME? DM THEM`). Order them clockwise from top-left in the order taught.
- **2–3 leaves per branch**, each ≤ 2 short lines (≤ ~18 characters a line), uppercase.
- One **doodle** per leaf where it helps: a tick for "do", a cross for "don't", a thought cloud for
  a mindset quote, a speech bubble for a script line.
- Only what the speaker actually said. No invented stats, no advice they didn't give.

## 2. Write the layout

Copy `maps/3-week-window.js` to `maps/<name>.js` and replace the content. The canvas is about
2000x1400 with the centre box at (765,585) 470x240; the engine re-frames the drawing with even
padding afterwards, so only relative positions matter. Helpers (all from `engine.html`):

| helper | use |
|---|---|
| `branch(P, w0, w1, COLOR)` | tapered bezier, `P` = 4 points `[[x,y]…]`. Main branch 50→20 from the box edge; leaf twigs 18→7 from the main branch's end |
| `label(P, text, w, side=-1, size)` | text along a branch, always reads left to right. `side` 1 puts it below. Long text on a short branch gets cut: shorten the words or lengthen the branch |
| `leaf(x, y, lines, anchor="middle", size)` | leaf text at the end of a twig. Use `"start"` for leaves on the right side |
| `tick(x,y,s)` `cross(x,y,s)` | do / don't |
| `cloud(x,y,w,h,lines,size,tail)` `speech(x,y,w,h,lines,size,tailX)` | thought / spoken words |
| `stopwatch` `phone` `robot` `bucket(x,y,fill)` `moneybag` `mapIcon` `smiley(x,y,r,fill,mood)` `hearts` `sweat` | doodles |

Colours: `ORANGE PINK CYAN GREEN BLUE PURPLE YELLOW`, one per branch, with its twigs in the same colour.
The credit defaults to `© The Content Revenue Lab · Skool Community`; set `CREDIT = "…"` in the map
file to change it, or `""` to hide it.

To add a doodle the map needs, add a small function to `engine.html` in the same style
(thick `INK` outlines, flat fills, `stroke-width` 4–6) so other maps can use it too.

## 3. Render, check, look

```
node tools/mindmap/render.js tools/mindmap/maps/<name>.js videos/<project>/packaging/<name>-mindmap.png
```

`render.js` fails (exit 1) and names the texts that touch, or that sit near the edge. Nudge
coordinates and re-run until it says `spacing: OK`. Then **read the PNG** (at `--scale 1` while
iterating). The checker only compares text with text, so look for:

- labels running over a doodle, a branch or the centre box (most often the first letters of a branch label)
- a doodle touching a leaf's text (move the doodle down or sideways, not the text)
- lopsided white space, e.g. one empty quadrant. Move leaves and doodles in rather than shrinking text

Hand over the final at `--scale 2` (4000x2800). Offer a square (1:1) or 4:5 version if it's for a feed.

## Rules

- Original artwork only. When the user shares a reference image, match its *style* (hand drawn,
  colourful, tapered branches, doodles) and never trace or copy its drawings, text or layout.
  Leave off the reference's credit line.
- Keep the credit line on every map unless the user says otherwise.
- A map's `.js` layout is committed. Rendered PNGs follow the project's media rules (outputs aren't committed).
- In a sandbox whose Playwright Chromium can't start, point `CHROME_PATH` at a Chrome binary.
