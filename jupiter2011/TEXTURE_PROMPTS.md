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

# Forest planet textures (Mission 2, LOCKSMITH): 4 sheets, 16 textures

Each prompt is complete on its own: copy it exactly. Square (1:1), as big as possible. Name them `sheet_fo1` to `sheet_fo4`.
The four ground types in sheet 1 get blended across the terrain with noise, so no stretch of ground repeats.

**Sheet 1: four kinds of forest floor** → `fo_moss`, `fo_needles_floor`, `fo_mud`, `fo_roots`
> A texture sheet: a square image split into a 2×2 grid of four separate square texture swatches, separated by thin straight black lines. Each swatch is a seamless tileable game texture of the ground of a dark alien forest, seen from directly above, flat orthographic top-down view, evenly lit, no shadows, no perspective, no objects sticking up. Top left: thick damp green moss in clumps with black soil showing between. Top right: a carpet of fallen brown and rust-coloured pine needles with small twigs and cones. Bottom left: dark wet mud with puddles, tangled thin roots and a few rotting leaves. Bottom right: a mat of black roots and moss with thin cracks glowing a faint warm gold deep inside. Muted, desaturated greens and browns with a slight cold blue-green tint, photographic detail painted over by hand, slightly crunchy like 256px textures from a low-poly indie horror game. No text, no logos, no people.

**Sheet 2: bark and rock** → `fo_bark`, `fo_bark2`, `fo_rock`, `fo_rock2`
> A texture sheet: a square image split into a 2×2 grid of four separate square texture swatches, separated by thin straight black lines. Each swatch is a seamless tileable game texture, flat straight-on view, evenly lit, no shadows, no perspective. Top left: very old giant spruce bark with deep vertical furrows, rough dark brown and grey plates, moss and pale lichen patches. Top right: smooth pale grey alien tree bark with dark horizontal scars and faint vein-like ridges. Bottom left: dark wet granite rock with cracks and ledges, green moss growing in the cracks. Bottom right: rough black volcanic rock with crusty orange-grey lichen and small holes. Muted, desaturated, cold and damp-looking, photographic detail painted over by hand, slightly crunchy like 256px textures from a low-poly indie horror game. No text, no logos, no people.

**Sheet 3: plants to cut out (magenta background)** → `fo_branch`, `fo_fern`, `fo_grass`, `fo_hangmoss`
> A square image split into a 2×2 grid of four separate squares, separated by thin straight black lines, each square showing one plant photographed straight from above and laid flat, on a solid flat pure magenta (#FF00FF) background with no gradient, no shadow and no texture so the plant can be cut out cleanly. Top left: a spruce branch laid horizontally, woody stem from the left edge to the right, dense short dark blue-green needles on both sides, thinner toward the tip. Top right: a fern frond laid horizontally, stem from left to right, leaflets widest in the middle. Bottom left: a clump of tall thin wild grass blades standing upright from the bottom edge, dark green with dry yellowed tips. Bottom right: long strands of grey-green hanging moss dangling from the top edge downward. Evenly lit, natural and slightly ragged, muted dark greens, no other objects, no text, no logos.

**Sheet 4: river, ice and shore** → `fo_ice`, `fo_ice_thin`, `fo_sand`, `fo_stones`
> A texture sheet: a square image split into a 2×2 grid of four separate square texture swatches, separated by thin straight black lines. Each swatch is a seamless tileable game texture seen from directly above, flat orthographic top-down view, evenly lit, no shadows, no perspective. Top left: thick cloudy blue-grey river ice with trapped white air bubbles and long white crack lines. Top right: thin breaking ice, cracked into floating plates with black water showing between them. Bottom left: wet black volcanic sand with small dark pebbles and strands of dark green seaweed. Bottom right: a rocky shore of smooth round grey and black stones, wet and shiny. Cold, muted and dark, photographic detail painted over by hand, slightly crunchy like 256px textures from a low-poly indie horror game. No footprints, no text, no logos, no people.
