# Mission One textures: what to make (5 sheets, 20 textures)

Mission One (Case's house, the van, ODYSSEY-9, the crew) mostly uses plain flat colours right now. These sheets make it look real.

## How to make them

Same as last time:
- Make each image a **square (1:1)** **2×2 grid of four textures**, as big as you can get.
- Save them as `ody1.png` … `ody5.png`, or just send them in the chat in order.
- If a square isn't perfectly seamless, send it anyway. I'll crop it, fix the seams, shrink it to 256×256, and make the bump map.

Paste this style line at the end of every prompt:

> *Each square is a flat, straight-on, evenly lit seamless tileable game texture: no perspective, no shadows, no objects in front. Low-resolution hand-painted look over a photo source, slightly pixelated and crunchy like 256px textures from a retro low-poly indie horror game. Muted, slightly desaturated colours, a little worn. No text, no letters, no numbers, no logos, no flags, no people, no faces.*

---

## Sheet 1 (`ody1`): ODYSSEY-9 walls and floors (a clean 2011 spacecraft that slowly feels lived-in)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** off-white spacecraft interior wall panels, rounded rectangular panels with thin grey seams and small recessed screw heads, faint scuffs and fingerprints, slightly yellowed.
> **Top right:** dark grey rubber spacecraft floor matting with a fine square grip pattern, worn lighter along a walking line, a few scuffs.
> **Bottom left:** beige quilted soft insulation wall padding, stitched in diamond squares, fabric slightly puckered, a little grubby around the edges.
> **Bottom right:** white spacecraft ceiling panel with a long frosted light strip and a small round air vent grille, dust in the seams.

Becomes: `o9_wall`, `o9_floor`, `o9_pad`, `o9_ceiling`.

## Sheet 2 (`ody2`): ODYSSEY-9 machinery

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** a grey spacecraft control panel seen straight on, rows of small toggle switches, round push buttons and little square indicator lights (some lit green and amber), no labels.
> **Top right:** brushed aluminium sheet metal with fine scratches, a few dents and a greasy thumbprint.
> **Bottom left:** a dense bundle of grey, black and red cables held with white zip ties and velcro straps, running straight up and down.
> **Bottom right:** worn off-white fireproof cloth fabric (like a stowage bag), coarse weave, velcro patches, a coffee stain.

Becomes: `o9_panel`, `o9_metal`, `o9_cables`, `o9_cloth`.

## Sheet 3 (`ody3`): Case's house, inside (Virginia, 2011, lived-in)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** faded cream wallpaper with a small repeating pattern of tiny brown flowers, a few scuffs, slightly sun-bleached.
> **Top right:** honey-coloured oak floorboards, long planks, worn varnish, small scratches.
> **Bottom left:** old kitchen linoleum in a cream and pale green checker pattern, scuffed, a little yellowed.
> **Bottom right:** short beige living-room carpet seen from above, flattened along a walking path, a faint stain.

Becomes: `house_wallpaper`, `house_wood`, `house_lino`, `house_carpet`.

## Sheet 4 (`ody4`): Case's house, outside (late-summer suburb)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** white vinyl house siding, horizontal overlapping boards, a little green mildew near the bottom, dirt streaks.
> **Top right:** dark grey asphalt shingle roof, rows of shingles seen straight on, some curled, moss in a few gaps.
> **Bottom left:** a mowed suburban lawn seen from directly above, late-summer grass with dry yellow patches and a few clover leaves.
> **Bottom right:** old grey asphalt street seen from above, small cracks sealed with tar lines, a few pebbles.

Becomes: `house_siding`, `house_roof`, `lawn`, `asphalt`.

## Sheet 5 (`ody5`): the crew's clothes and skin (makes the people look real)

> A texture sheet: a 2×2 grid of four separate square texture swatches, separated by thin straight black lines.
> **Top left:** light grey heavy nylon flight-suit fabric, close twill weave, with a straight stitched seam running across it and a few creases (neutral grey so it can be tinted any colour).
> **Top right:** red and black flannel plaid shirt fabric, soft brushed cotton, slightly faded.
> **Bottom left:** blue denim, faded, close-up weave, a small worn patch.
> **Bottom right:** a close-up of plain human skin with soft pores and very faint freckles, neutral light tone, evenly lit, nothing else in frame.

Becomes: `suit_fabric`, `flannel`, `denim`, `skin`.

---

### Optional but nice: the Keys

If you want the Keys to look as good as the crew, one more single square (not a grid) helps:

> **`key_brass`**: old tarnished brass metal close-up, dark green-brown patina in the scratches, a few bright worn spots, fine hammered dents. *(plus the style line)*
