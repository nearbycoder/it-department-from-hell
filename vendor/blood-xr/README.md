# Blood XR runtime subset

Vendored under the [MIT license](LICENSE) from [nearbycoder/blood-xr at 55d6264](https://github.com/nearbycoder/blood-xr/tree/55d6264892c531084004f7c99699d3cb506a0b03). Includes the Blood ABI, geometry, typed input, interaction and world packages, the corresponding browser core, WebGL2 renderer, flat input, WebXR input and session management. The project adapts the blank experience's export boundary in `game/exports.blood`. There is no editor, live control, general-purpose browsing, music engine or external asset loader in this build.

Changed here: `world` can keep things just outside the view, so that their shadows stay (`World.shade`), and the WebGL renderer has this game's surface model with a shadowed key light, in `host/gl/office.js`, along with a traced light volume, skin and hair. `renderer.fade` darkens everything, for closed eyes. `MATF_COVER` turns a picture's alpha into multisample coverage, for hair.

For Blood 0.0.24, `World.write_stream` lends its buffers with `[..]`, as upstream does in e7ff65e. The compiler counts what
`slice_mut` returns as borrowed until the function ends.

The input tracker accepts either grip or aim for an XR controller. Losing both poses
uses the existing tracking grace period and zeros the stick, even when the gamepad
stays connected. Flat input and transient pointers still work independently.
Software rendering reuses the desktop shadow map in XR. Hardware rendering keeps
its usual half-rate shadow updates.
