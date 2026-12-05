---
title: "Farmland"
tagline: "A cozy pixel world that lives on its own."
description: "A free, open-source pixel-art open world that runs in your browser. Thirty-five regions to wander, quests, fishing, farming, a cat called Willow, and a sunset you can just sit and watch."
status: "open-source"
kind: "app"
order: 7
art: "farmland"
artAlt: "A windmill, two trees, a chicken, a small farmer and a cat beside a hay bale"
platforms: ["Web", "Desktop", "Mobile"]
facts: ["Free", "No download, no account", "No game engine"]
links:
  app: "https://farmland.taohq.org"
  github: "https://github.com/NormVg/farmland"
---

**We are building a small world you can open in a browser tab and simply be in: a village that keeps living whether you play or not, and a long road out of it when you feel like going somewhere.**

## The Problem

Most games want something from you. A daily streak, a battle pass, a login, a few hundred megabytes before the title screen. Even the gentle ones tend to arrive with a to-do list.

We wanted the opposite: somewhere to go for five minutes between other things, that asks for nothing, remembers where you left off, and is still pleasant to look at if you put the controls down entirely.

## The Solution

Farmland is a hand-built 2.5D pixel world that runs in any modern browser, on a keyboard, a mouse or a phone screen.

You start in Hearthwick, a riverside market village. Villagers wander the square, the river turns the mill wheel, and your tabby cat Willow trots along behind you. Walk far enough and the world opens up into thirty-five regions: snowy peaks, a haunted jungle, a walled castle, desert ruins, a Roman city, and past the old edges a gentler far country of sheep downs, apple orchards and cherry-blossom terraces.

- **Things to do, never things you must do**: twenty-six quests, fishing, cooking at any campfire, carrots and pumpkins on your own homestead, a horse to befriend, sea shells to collect.
- **A world that moves without you**: an eight-minute day, rain and snow, sailboats tacking across the sea, balloons drifting overhead, paper lanterns rising off the lakes at dusk.
- **Willow**: she has a mood and a bond with you, and as it grows she learns to lead you down secret paths, purr you back to health and sniff out buried chests.
- **It plays itself**: leave it alone for a few seconds and the hero carries on their own little story, with a lo-fi soundtrack composed live in the browser. Touch anything and you are back in control.
- **Safe where it counts**: monsters roam the wilds, but villages are always safe.

## How It's Made

There is no game engine underneath. The renderer, the sprites, the sound and the map are all written from scratch in TypeScript on [Nuxt](https://nuxt.com). Every sprite is data painted by code and every sound is synthesised on the fly: nothing you see or hear in the world comes from an image or audio file. We wrote about it in [A game with no image files](/writing/a-game-with-no-image-files).

The sound effects use our own [web-have-sounds](/products/web-have-sounds) library.

## Play It, Read It

- **Play**: [farmland.taohq.org](https://farmland.taohq.org). No download, no account. Your progress saves in your browser.
- **Source**: [github.com/NormVg/farmland](https://github.com/NormVg/farmland). Issues and pull requests welcome.
- **First steps**: walk to Elder Bram in the village square and press `E`.
