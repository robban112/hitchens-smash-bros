# Hitchens Smash Bros

An original Swedish-language platform fighter. This first playtest features Bobban and Phille (Philip) in a six-level colosseum.

## Play

Select a fighter, starting lives and a bot difficulty. For local two-player play, choose **Spelare 2** and connect a controller for the second player. Solo players can use either input.

### Online duel

1. Select **Spela online → Skapa rum** and send the link from **Kopiera länk** privately. Join within five minutes.
2. The guest opens the link and clicks **Anslut**, or enters the 12-character code manually. Both players choose a fighter. The creator sets the stock count.
3. The guest selects **Redo**. The creator selects **Starta duell**. Keep the host tab active. Use **Till lobbyn** after the match to play again.

Vercel handles the temporary handshake. The creator simulates the match and the guest sends controls over direct WebRTC. Peers can see each other's network addresses. Some networks block direct connections. There is no relay. If the guest disconnects, a bot takes over for up to 30 seconds. Rejoin using the same tab and code. If the host leaves, the match ends.

- Move with WASD, jump with Space, drop with S + Space and grab a ledge with U. Offstage, hold toward the arena and press Space for a stronger air jump. Use W + K for extra height.
- Tap J (Xbox X or PlayStation Square) for each light strike. Bobban cuts, reverses, stabs and spins. Phille sweeps, lifts and chops. Queue one follow-up during a swing or tap within 0.35 seconds of its recovery. Being staggered resets the chain.
- K uses a special, L starts a heavy strike. Try W + K to recover, S + K for smoke or healing, and a horizontal direction + K to dash.
- Hold Shift to block. E dodges. U grabs. I throws a picked-up barrel.
- At full yellow charge, hold and release Q for Bobban's golf swing or press Q for Phille's beer slam.
- Esc pauses offline. Online, the match continues while the menu is open. Choose **Kontroller** in the menu for controller mappings.

## Develop

Use Node 24 and run `npm ci`, then `npm run dev`. Run `npm test` for simulation tests and `npm run build` for the production bundle. With Edge installed, run `node tests/browser.mjs http://localhost:5173/` against a running server. Screenshots go to test-results.

## Assets

Run `blender -b --factory-startup --python-exit-code 1 --python art/create.py` from the repository root with Blender 5.3. This regenerates art/duel.blend and both public GLB files. The models use articulated object hierarchies animated by the game. Keep personal photos in the ignored private directory.

The original colosseum score and combat sounds are in public/audio. Press Esc to adjust music and effects separately. This test has no recorded dialogue.


