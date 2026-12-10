# Surface textures: image prompts (Mouthwashing-style)

✅ **All 4 sheets are in the game** (`src/assets/textures/`). Each square was cropped, made seamless, shrunk to 256×256, and given a normal map (`*_n.webp`) so it catches the light like a real bumpy surface. The Black Box floor keeps its original look.

**4 images, each one a 2×2 grid of 4 textures = 16 textures.** I crop each square out, fix the seams so it repeats, shrink it to 256×256 for the crunchy look, and wire it into the game.

How to make them:
- Make each image **square (1:1)**, at the biggest size you can get.
- Save them as `sheet1.png` through `sheet4.png`, or just send them in the chat in order.
- If a square isn't perfectly seamless or the grid is a bit off, that's fine. Send it anyway and I'll fix it.

Paste this style line at the end of every prompt:

> *Each square is a flat, straight-on, evenly lit seamless tileable game texture: no perspective, no shadows, no objects in front. Low-resolution hand-painted look over a photo source, slightly pixelated and crunchy like 256px textures from a retro low-poly indie horror game. Grimy, worn, muted desaturated colours with a faint sickly yellow tint. No text, no letters, no logos, no people.*

---

## Sheet 1: Mission 1, the Black Box (industrial food freighter)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** riveted grey-green metal spaceship wall panels with a thin seam, flaking paint, rust bleeding from the rivets, grease handprints and dirty streaks.
> **Top right:** worn diamond-tread steel floor plating, scuffed shiny where people walk, dark grime in the treads, oil stains.
> **Bottom left:** dirty off-white square ceiling panels with a slotted air vent, water-stain rings, dust in the seams.
> **Bottom right:** the side of a heavy olive-drab plastic cargo crate with moulded ribs, scraped corners, faded stencil shapes, dried spills.

Squares become: `bb_wall`, `bb_floor`, `bb_ceiling`, `bb_crate`.

## Sheet 2: Mission 2, the Cradle (homely long-haul ship)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** cream and beige enamel spaceship wall panels with rounded edges, yellowed like an old fridge, a thin brass trim line, chips showing grey metal, smudges.
> **Top right:** warm brown wood-look vinyl floor planks, cheap printed grain, worn pale in the middle, small scratches.
> **Bottom left:** warm off-white quilted vinyl ceiling padding with button studs, slightly yellowed, a few stains.
> **Bottom right:** short-pile 1970s carpet in muted brown, orange and mustard with a simple repeating geometric pattern, flattened and stained.

Squares become: `cr_wall`, `cr_floor`, `cr_ceiling`, `cr_carpet`.

## Sheet 3: fabrics and cold rooms

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** worn mustard-and-brown tweed couch upholstery, coarse weave, pilled and faded, small stains.
> **Top right:** small square pale blue-grey clinical wall tiles, dirty grout lines, a few cracked tiles, rust drip stains.
> **Bottom left:** thick white frost and ice crystals over brushed steel, patchy, with frozen drips.
> **Bottom right:** heavy slate-blue canvas work-coverall fabric, twill weave, faded, with oil smudges.

Squares become: `cr_couch`, `med_tile`, `frost`, `coverall`.

## Sheet 4: planet, Earth and wood

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** cracked black volcanic glass ground seen from straight above, grey dust in the cracks, a few thin glowing gold lines running through the cracks like circuitry.
> **Top right:** rough dark alien rock cliff face, layered and fractured, faint gold flecks, seen straight on.
> **Bottom left:** old painted cinder-block basement wall, dirty off-white paint peeling, damp stains, cobwebs in the mortar.
> **Bottom right:** scratched dark walnut tabletop wood, worn varnish, mug rings.

Squares become: `ls_ground`, `ls_rock`, `basement_wall`, `wood`.
