# Hitchens Smash Bros

An original Swedish-language platform fighter. This first playtest features Bobban, Phille (Philip), Bobbo and Thiccel in a six-level colosseum.

## Play

Select a fighter, starting lives and a bot difficulty. For local two-player play, choose **Spelare 2** and connect a controller for the second player. Solo players can use either input.

### Private game rooms

1. Choose **Spela online → Skapa spelrum**. Use **Bjud in** to share one private link with all friends. They can also enter the 12-character room code.
2. Change **Matchtyp** and **Liv** in the room. Connected players keep their heroes. A smaller format requires enough space for everyone. New positions default to bots. Switch **Dator** to **Spelare** for another guest.
3. In team games, the host can move guests using the seat selector and set each bot's hero and difficulty. Each guest selects **Redo** again after settings change.
4. Keep the host tab open. Return after a match or use Esc and **Avbryt till rummet** as host to change settings together.

Run `node tests/teams.mjs http://localhost:5173/` for mixed teams. Add `--full` for six human seats or `--ffa` for a three-player free-for-all.

### Online duel

1. Select **Spela online → Skapa spelrum** and send the link from **Bjud in** privately.
2. The guest opens the link and clicks **Anslut**, or enters the 12-character code manually. Both players choose a fighter. The creator sets the stock count.
3. The guest selects **Redo**. The creator selects **Starta duell**. Keep the host tab active. Use **Till lobbyn** after the match to play again.

Vercel handles the temporary handshake. The creator simulates the match and the guest sends controls over direct WebRTC. Peers can see each other's network addresses. Some networks block direct connections. There is no relay. If the guest disconnects, a bot takes over for up to 30 seconds. Rejoin using the same tab and code. If the host leaves, the match ends.

- Move with WASD. Tap W for a short hop, hold for a full jump and press it again to double jump. Tap S while falling to fast-fall. Tap S to drop one platform or hold to descend to the main floor. Grab a ledge with U. Offstage, hold toward the arena and press W for a stronger air jump. Use W + K for extra height.
- Press W + J to launch a fighter, then jump on contact and press W + J again for an aerial juggle. S + J sweeps on the ground and spikes in the air. Use A/D + J in the air to strike forward or behind relative to takeoff. Neutral J in the air sweeps around you.
- On contact, branch a light chain into a directional attack or jump. Bobban and Bobbo can also branch into specials. Phille can follow a launcher with a special. Thiccel can transform after landing a pounce or dive. Misses retain recovery.
- Every fighter has a J + K attack and three eight-way finishers after two neutral J taps. Aim with WASD or the stick and press J for the signature, K for a projectile or L for a close-range smash. Thiccel has separate combinations in each form. See the Swedish character guide for move details.
- Bobban can somersault with both blades by pressing J + K together. Press J twice, then aim on the third J for a flying dropkick. Leave the direction neutral for the four-hit dagger chain.
- Tap J (Xbox X or PlayStation Square) for each light strike. Bobban stabs low, cuts upward, thrusts and spins. Phille sweeps, lifts and strikes with the haft. Queue one follow-up during a swing or tap within 0.35 seconds of its recovery. Being staggered resets the chain.
- K uses a special, L starts a heavy strike. Try W + K to recover, S + K for smoke or healing, and a horizontal direction + K to dash.
- Shift blocks three hits including parries, then recharges for five seconds. Space dodges. U grabs. I throws a picked-up barrel.
- At full yellow charge, hold and release Q for Bobban's golf swing or press Q for Phille's beer slam.
- Esc pauses offline. Online, the match continues while the menu is open. Choose **Kontroller** in the menu for controller mappings.

## Develop

Use Node 24 and run `npm ci`, then `npm run dev`. Run `npm test` for simulation tests and `npm run build` for the production bundle. With Edge installed, run `node tests/browser.mjs http://localhost:5173/` against a running server. Screenshots go to test-results.

## Assets

Run `blender -b --factory-startup --python-exit-code 1 --python art/create.py` from the repository root with Blender 5.3. This regenerates art/duel.blend and both public GLB files. The models use articulated object hierarchies animated by the game. Keep personal photos in the ignored private directory.

The original colosseum score and combat sounds are in public/audio. Press Esc to adjust music and effects separately. This test has no recorded dialogue.


