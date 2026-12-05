---
title: "Growing a world without losing anyone's save"
date: "2026-12-06"
author: "taohq"
description: "Farmland's map grew from 48 by 32 tiles to 416 by 444 in two weeks. Here's how we kept rivers joined, bridges honest and every player's progress where they left it."
product: "farmland"
---

The first map of [Farmland](/products/farmland) was 48 tiles wide and 32 tall: a coast, a river and one bridge. Two weeks later it's 416 by 444, with thirty-five regions and more than seven thousand things placed in it.

It got there one push at a time: doubled, then grown south to 256 by 300, then out to 320 by 356, and most recently grown on every side at once for the far country. Each step taught us something about changing a world that people are already living in.

## The map is a text file

The whole world is one JSON file. The ground is 444 strings of 416 characters each, one character per tile: `.` for grass, `~` for water, `s` for sand, `n` for snow, `-` for a lane. Objects (trees, houses, sheep, a telescope) are listed with a type and a tile.

That makes the map easy to grow with scripts, and easy to break with them. A builder script that paints a beach can quietly paint over the mouth of a river. Ours did exactly that.

## Tests that walk the world

So the map has tests, and they read like a list of things a player would notice:

- **The water is one body.** Starting from the highland tarn, a flood fill must reach the ocean at the edge of the world. If a beach cuts a river off from the sea, the test fails. That's how we caught ours, and later caught a new river that stopped a few tiles short of its lake.
- **Every landmark can be reached from where you start.** All 107 of them, on foot. A new island with no causeway fails the build.
- **Bridges land on both banks.** A crossing that ends in open water is a pier to nowhere. We had two, on a ferry landing and a harbour, and the test made us take them out.
- **Nothing stands where it shouldn't.** No trees in the river, no houses on cliffs, no benches in the middle of a lane. Water creatures get an exception; gulls may stand at the shore. When we placed the new hot spring, the first version sat squarely on a path, and the test said so before anyone could walk into it.

Together with the engine tests, the suite is forty-one tests. It runs in a couple of seconds, and it's the reason we can grow the map with confidence instead of crossed fingers.

## The hard part: everyone's save

Growing a map to the east or south is easy. Existing tiles keep their coordinates; you just add more.

Growing it to the north and west is not. To add land above and to the left, the old world has to move: in the latest expansion, everything shifted 48 tiles right and 40 tiles down. The village you remember is still there, just at a new address.

And a lot of a player's progress is stored by address. A chest you opened is remembered as "chest at 112, 86". So is the carrot patch you planted, the soil you watered, the gate you unlocked, the spot where you last stood.

Without care, every one of those would suddenly point at the wrong place. Your opened chest would be closed again. Your crops would be floating somewhere in a field you'd never seen.

So saves now carry a map revision number. When the game loads a save from before the shift, it moves every stored address by the same 48 and 40 before doing anything else, then marks the save as current. Players never see it happen. They open the game and are standing exactly where they were, with every chest still open.

## Keeping homes in the family

One subtler thing. Every house in Farmland belongs to someone: a name, a roof colour, a yard with a woodpile or a mailbox. Those are picked by hashing the house's position, so they're stable without being stored.

Shift the map, and every hash changes. Every villager would wake up in a stranger's house with a different coloured roof.

The fix was to hash the house's *original* position, with the shift taken back out. Homes in the old world keep their owners, roofs and yards exactly. Homes in the new far country get their own, and they're ordered after the old ones so nobody's name gets borrowed.

## What we'd tell anyone building a world

Treat the map like code. Put it in a format you can diff, and write tests that describe the world the way a player would experience it: connected, reachable, nothing in the wrong place.

And when you have to move the ground under people's feet, move their belongings with it.

The source is on [GitHub](https://github.com/NormVg/farmland). The migration is in `app/utils/world-shift.ts` and the map tests are in `test/world-map.test.mjs`. Or skip the code and [walk the new far country](https://farmland.taohq.org).
