# YouTube Videos

Faceless, story-led Shorts that explain the female body: what women ask about and school never taught.
Recurring cast: **Winnie** (always cold), **Sonny** (always hot) and **Red** (a blood cell).
Signature device: a **thermal camera** that shows what the eye can't.

Everything is made in code with Claude Code and the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) style library (code MIT; docs CC BY-NC 4.0, films we make are ours).

## Layout

| Path | What it is |
|---|---|
| `NOTES.md` | Decisions, research findings and notes for the next build |
| `research/index.html` | Research brief: how Shorts pay (incl. the Feb 2027 rule), niche, competition, plan |
| `episodes/01-why-shes-always-cold/storyboard/` | First storyboard (pencil version) |
| `episodes/01-why-shes-always-cold/pencil-v1/` | First attempt: Colored-Pencil cutaway engine (three.js), treatment, facts, stills |
| `episodes/01-why-shes-always-cold/short-v2/` | Current direction: 3D office + 2D toon cast + thermal camera, vertical 1080x1920 test frames |

## Rendering

Both versions are pages that expose `window.render(t)` and are captured with the Lemo-Opuscar tools:

```sh
# install the library once (see its README), then from the library root:
LEMO_ANGLE=swiftshader node core/render/still.mjs <path-to>/short-v2 1.5 3.0 5 --size 1080x1920
```

`LEMO_ANGLE=swiftshader` is only needed on machines without a GPU (like cloud sessions).

## Credits

- Fonts: Baloo 2, IBM Plex Mono, LXGW WenKai (all SIL OFL, licence files next to each font).
- `pencil-v1/main.js` adapts the Lemo-Opuscar colored-pencil demo engine (MIT).
- Facts and sources: `episodes/01-why-shes-always-cold/pencil-v1/FACTS.md`.

# Studio (Remotion)
`studio/` is the Remotion project for story shorts, built on the cartoon-3d-short skill templates (MIT, fahniazz/claude-shorts-skills).
Render stills: `cd studio && CHROME_PATH=<chrome> REMOTION_GL=angle node scripts/bridge-stills.mjs out/name_ 60,330 0.5` (in a cloud session without a GPU use REMOTION_GL=swangle).
