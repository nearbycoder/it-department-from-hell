# Blood XR runtime subset

Vendored under the [MIT license](LICENSE) from [nearbycoder/blood-xr at 55d6264](https://github.com/nearbycoder/blood-xr/tree/55d6264892c531084004f7c99699d3cb506a0b03). Includes the unmodified Blood ABI, geometry, typed input, interaction and world packages, the corresponding browser core, WebGL2 renderer, flat input, WebXR input and session management. The project adapts the blank experience's export boundary in `game/exports.blood`. There is no editor, live control, general-purpose browsing, music engine or external asset loader in this build.

The game extends the host shader for the shared label atlas, work lights and room lighting. See the rendering notes in the project documentation.
