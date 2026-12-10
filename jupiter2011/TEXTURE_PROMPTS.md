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

---

# Forest planet textures (Mission 2, LOCKSMITH)

Each prompt is complete on its own: copy it exactly, with nothing added. Make every image square (1:1). Save as the name shown (for example `fo_floor.png`) or send it in chat with its name.

**`fo_floor`: the forest floor**
> Seamless tileable game texture of a dark alien forest floor seen from directly above, flat orthographic top-down view, evenly lit, no shadows, no perspective. Thick damp green moss in patches mixed with black soil, fallen brown pine needles, small twigs, a few tiny pale pebbles, and thin cracks in the moss with a faint warm gold glow deep inside them. Muted, desaturated greens and browns with a slight cold blue-green tint. Photographic detail painted over by hand, slightly crunchy like a 256px texture from a low-poly indie horror game. Grimy and natural, with no repeating obvious features, no objects sticking up, no text, no logos, no people.

**`fo_bark`: tree bark**
> Seamless tileable game texture of very old giant spruce tree bark, flat straight-on front view as if the trunk were unrolled flat, evenly lit, no shadows, no perspective, no visible edges of the tree. Deep vertical furrows between rough dark brown and grey plates, patches of green moss and pale grey-green lichen, a few thin cracks and sap stains. Muted, desaturated, dark and damp-looking. Photographic detail painted over by hand, slightly crunchy like a 256px texture from a low-poly indie horror game. Tiles seamlessly top to bottom and left to right, no text, no logos, no people.

**`fo_needles`: a spruce branch**
> A single flat spruce tree branch photographed straight from above and laid out horizontally across the image, the woody stem running from the left edge to the right side, covered in dense short dark green needles that spread out on both sides and get thinner and sparser toward the tip on the right. Dark blue-green and deep green needles with a few lighter fresh tips, natural and slightly ragged. The whole background is solid flat pure magenta (#FF00FF) with no gradient, no shadow and no texture, so the branch can be cut out cleanly. Evenly lit, no perspective, no other objects, no text, no logos.

**`fo_fern`: a fern frond**
> A single fern frond photographed straight from above and laid out horizontally across the image, the stem running from the left edge to the right, with leaflets on both sides that are widest in the middle and small at both ends. Deep muted green with slightly darker edges, a little wilted and natural. The whole background is solid flat pure magenta (#FF00FF) with no gradient, no shadow and no texture, so the fern can be cut out cleanly. Evenly lit, no perspective, no other objects, no text, no logos.

**`fo_rock`: mossy hillside rock**
> Seamless tileable game texture of dark wet granite rock on a forest hillside, flat straight-on view, evenly lit, no shadows, no perspective. Rough grey-black stone with cracks and ledges, thick green moss growing in the cracks and over the top edges, small ferns' roots and dirt in the gaps. Muted, desaturated, cold and damp-looking. Photographic detail painted over by hand, slightly crunchy like a 256px texture from a low-poly indie horror game. Tiles seamlessly in every direction, no text, no logos, no people.

**`fo_shore`: the black beach**
> Seamless tileable game texture of a wet black volcanic sand beach seen from directly above, flat orthographic top-down view, evenly lit, no shadows, no perspective. Fine black sand, small smooth dark grey pebbles, strands of dark green seaweed, a thin shiny wet sheen, and a few pale bits of broken shell. Muted, cold and dark. Photographic detail painted over by hand, slightly crunchy like a 256px texture from a low-poly indie horror game. Tiles seamlessly in every direction, no footprints, no text, no logos, no people.

**`fo_ice`: the frozen river**
> Seamless tileable game texture of thick frozen river ice seen from directly above, flat orthographic top-down view, evenly lit, no shadows, no perspective. Cloudy blue-grey ice with trapped white air bubbles, long white crack lines running across it, dark water showing through in a few thin places, and a light dusting of frost. Cold, muted and slightly see-through looking. Photographic detail painted over by hand, slightly crunchy like a 256px texture from a low-poly indie horror game. Tiles seamlessly in every direction, no text, no logos, no people.
