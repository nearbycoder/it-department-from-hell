<img src="assets/icon.svg" width="64" height="64" alt="">

# IT Department From Hell

An IT support simulator for people who haven't suffered enough. You are the whole department. Fix the
computers, exorcise the printer, stamp the paperwork, and try to clock out before the building does.

**[Play it in a browser or a headset](https://nearbycoder.github.io/it-department-from-hell/play.html)** ·
[Visit the help desk](https://nearbycoder.github.io/it-department-from-hell/)

![Wendy Tabs watches your computer burn during a power cut](web/media/shot-cover.webp)

It is made for VR hands. Tickets, stamps, cables, screws, memory sticks and the phone are things you pick
up. It also plays with a mouse, a keyboard or a touch screen.

## Run it

You need Node 22 or newer. The compiled simulation is in the repository, so nothing else is needed to play.

```sh
npm install
npm run dev      # http://localhost:4173, rebuilds as you edit
npm test         # the simulation, in Node
npm run e2e      # the site, the game and emulated headsets, in Chrome
```

A headset only opens WebXR on a secure page. Use the hosted game, or forward the port over USB with
`adb reverse tcp:4173 tcp:4173`.

To change the simulation, install the [Blood](https://blood-lang.org) toolchain with
`sh .github/install-blood.sh` and run `npm run compile`.

## Controls in a headset

| | Controllers | Bare hands |
| --- | --- | --- |
| Pick up, press, turn | Grip or trigger, or just poke | Pinch, make a fist, or poke |
| Walk | Left stick | |
| Turn, teleport | Right stick | Thumbs-up lean, or an L with finger and thumb |
| Back to the desk | B or Y | |
| Tablet | A or X | Show yourself your open palm |

The controller on the front edge of the desk sets the desk height, your height and how far your arms
reach. Left-handed layouts, snap turning and stress-free shifts are in the settings.

To switch hands during a call, grip the handset with your other hand before letting go. Hold it to
either ear and return it to the cradle to hang up. With hints on, the gold brackets close and turn
green when you can release a plug or part. Putting a network lead back in its own socket keeps the clip.

Probe the machine or ask the caller for details. The live check on the paper and in the service record
updates as you work. An emergency or a new sign-off request cancels verification. Clear it and stamp
again. In a shared shift, either technician can send a receipt. The lead keeps the save.

When alarms overlap, the wristwatch counts the open incidents and shows how long you have until the
next one spreads. The red STOP button handles the first incident on the board at the price shown.
For a free fix, follow the equipment prompts, swat the flying paperwork or aim the extinguisher.

## Sound at the desk

Open **Preferences → Sound mixer** on the desktop or tablet. Tap Music, Voice or Effects to mute
that channel, or use **−** and **+** to adjust it. The browser remembers the three levels. **M**
toggles the master. Dispatch captions appear even with sound and repair hints off. In a headset,
the ringing phone and the stamp follow the desk height and mirrored layout. ASMR keeps the office sounds.

After the first interaction, the dispatcher announces tickets, Friday Deployment, overlapping
incidents and clock-out. Picking up the phone gives the caller the line. *Your Call Is Important*
plays for 41 seconds, then gives the desk some quiet. Take five to hear it again. The game loads
its recordings from this site and can reuse them during a connection loss while the page stays open.

## Where things are

| | |
| --- | --- |
| `game/` | The simulation, the office and the hands, in Blood |
| `content/` | Tickets, people, lessons and the contract between the game and the page |
| `web/` | The help desk site, the page around the game, printed surfaces and sound |
| `vendor/blood-xr/` | [Blood XR](https://github.com/nearbycoder/blood-xr) with this game's surface model |
| `tests/` | Simulation tests, and a robot that plays the game by hand in an emulated headset |
| `scripts/` | Builds, the dev server, the coworkers, and the trailers, which are filmed in the game |

The light in each office is traced ahead of time. After moving a wall, a lamp or anything big in
`game/environment.blood`, run `npm run compile` and then `node scripts/light/bake.mjs`. It takes half a
minute and needs Chrome. `scripts/surfaces/weave.py` draws the carpet, the ceiling tiles and the partition cloth.

`npm run films` shoots the trailers again: robot arms play the game in an emulated Quest 3 while the camera
runs. `npm run films -- --stills` takes the pictures on the site. Both need Chrome, FFmpeg and `cwebp`.

Run `npm run films -- gallery --stills` after building to recapture these four gameplay stills.

| Scene | Gameplay |
| --- | --- |
| [Overtime](web/media/shot-overtime.webp) | Gary clutches his head as the printer catches fire during Friday Deployment. |
| [Opening shift](web/media/shot-shift.webp) | Wendy waits behind the desk under the zero-day incident sign. |
| [On the phone](web/media/shot-handset.webp) | A gloved hand holds the red receiver as Pam proposes a daily meeting about the ticket. |
| [Patch panel](web/media/shot-patch.webp) | A left hand moves the red lead across the five color-coded sockets while June watches. |

## License

[MIT](LICENSE). Fonts keep their own licenses, next to the files in `web/fonts`. Models and printed
surfaces are drawn by the code here. The coworkers are built from
[MakeHuman](http://www.makehumancommunity.org) shapes, skins, hair and clothes, all CC0; see
[`scripts/people`](scripts/people/README.md). The recorded sounds, the game and trailer scores and the portraits in
`assets/art` were generated for this game.

Created in [T3 Code](https://t3.codes).
