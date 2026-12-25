Build me a Fortnite-like battle royale that runs in the browser. I've attached four reference pictures. Look at them closely before you do anything, and keep comparing your work with them the whole way through. The game has to look as good as they do.

# The game

- Third-person battle royale for people with short attention spans: fast matches, constant action, no dead time, no long walks.
- A big island with real, named locations squeezed close together so there is always something nearby. Put one major landmark location in the middle.
- Every house, restaurant and shop can be entered. No closed buildings, no fake doors. Interiors are furnished and have loot.
- Lots of intelligent bots. They loot, build, take cover, rotate with the storm, fight each other, and make human mistakes.
- Building with good physics: walls, floors, ramps and roofs in wood, brick and metal. Pieces take damage, break apart, and fall when nothing supports them.
- Good-looking guns that feel good: recoil, muzzle flash, reload animations, hit feedback, distinct sounds.
- Bosses that actually work. Each has its own location, attacks, weak moments and special loot. They never get stuck or stand still.
- A shop with skins I can earn by playing. No real money.
- Serverless multiplayer: friends join with a room code, peer to peer, no server of mine. Bots fill the empty places.
- Lots of little things: chests, supply drops, launch pads, gliders, emotes, breakable props, small secrets, quests.
- Christmas and winter spirit: snow drifting in the wind, fairy lights, decorated trees, presents, festive skins.
- Good animation and good lighting everywhere.
- Original characters, names and logos. Match the quality and style of Fortnite without copying its skins.

# Limits

- It must run smoothly on a Chromebook. Include a high-quality setting and a lighter one, with distance models, instancing and small textures where needed.
- I play on a laptop trackpad and keyboard, so everything must be comfortable that way, including aiming and building.
- No minigames where you fill a bar or line something up.

# What the reference pictures show

1. Key art: a red-haired hero with a top bun made of big, clean, sculpted hair shapes, armoured arms, a tank top and fingerless gloves; a muscular bearded man with a thick neck, large defined shoulders and forearms, a stitched vest, wrist wraps and a flowing cape; a mascot in tactical gear. Saturated colour, strong rim light, soft painted gradients.
2. Gliding: a woman seen from behind in a purple, white and teal bodysuit with crisp graphic panels, about 7 to 7.5 heads tall. The world has jagged snowy mountains, a giant stone wall with buttresses, patches of autumn and green, a turquoise lagoon and puffy clouds.
3. In game: a muscular man from behind with a V-shaped torso, a tactical vest, a chunky diagonal strap, a belt with loops and cargo trousers. Stylised pines and chunky bevelled fence planks. The screen has a compass at the top, minimap top right, team bars top left, shield and health bottom centre, and weapons and materials bottom right.
4. Close third person: a white-haired man with an eyepatch. His hair is dozens of short, layered, chiselled tufts fading into shaved sides. He has a padded collar with piping, a smooth jacket with soft folds, raised backpack straps and yellow gloves. Large clean shapes, crisp seams, very little surface noise.

# Characters: the part that matters most

Earlier attempts at this game failed here. I rejected all of these:

- smooth, blobby, realistic-looking bodies
- chunky low-poly people
- mannequins with big heads and simple outfits
- plain realistic people in thin clothes, with helmet-like hair and jagged edges where clothing meets skin

What I want:

- Stylised but clearly human: natural adult proportions of about 7 to 7.5 heads, broad shoulders and thick necks on the men, strong readable outlines.
- High detail with plenty of triangles, spent on the face, hands, hair and outfit edges.
- Appealing faces with expression, well-shaped eyes, nose, lips and ears. No heavy eyeliner and no blank stare.
- Hair built from many layered tufts or large sculpted shapes, never a cap.
- Layered outfits with real thickness: collars, cuffs, straps, seams, piping, buckles, pockets, and folds where cloth bends.
- Hand-painted textures: soft colour gradients, painted shadows and highlights, worn edges, and clearly different materials for skin, knit, fur, leather, cloth and metal.
- Relaxed natural hands, feet planted on the ground, no clothing passing through the body, and bouncy, lively animation.

The past characters I pointed to as the ones to learn from are in The Last Meridian. If you can open my GitHub repository clonevpn333-bot/game, study the `meridian/` folder on the branch `claude/great-volta-mbsf0t`, starting with `meridian/src/rig.js`. Study how real Fortnite characters are built too: shape, hair, materials, texture painting and lighting.

# How to work

1. Make one finished Christmas hero first. Nothing else until that hero is right.
2. Render the hero from the front, side, back and close up on the face, in game lighting. Put the renders next to my reference pictures and list honestly what is worse. Fix it and repeat. If an approach stays bad after a few rounds, change the approach instead of polishing it.
3. Show me the hero only when it holds up beside the references. Never tell me something looks good when it doesn't.
4. Once I approve the hero, build a small playable match early: one location, looting, shooting, building and a few bots. Then grow it to the full game, giving me playable versions often.
5. The rest of the cast, the bosses, the guns, the buildings and the world all have to meet the same standard as the hero.
6. Before you call anything finished, play it yourself. Check that every building can be entered, bots and bosses never get stuck, unsupported builds fall, a full match can be won, two players can join each other, and the frame rate holds on the lighter setting.

Start by telling me briefly what you see in the four pictures and how you will build the hero. Then make the hero.
