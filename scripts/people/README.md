# Making coworkers

`build.py` makes the fifteen people in `web/people`: a mesh of 12,000 to 22,000 triangles each with a 44-joint
skeleton, thirteen expressions and one 2048 × 1024 picture. `game/people.blood` bends them. Nobody here is
based on a real person.

| | |
| --- | --- |
| `cast.py` | Who they are: shape, skin, hair, clothes and colours |
| `build.py` | Puts each of them together and writes `NN.bin` and `NN.webp` |
| `thin.py` | Removes triangles nobody would miss |
| `sheet.py` | Renders a contact sheet, to look at them side by side |

It needs Blender 4 or newer and three things in one folder, `SOURCES`:

- `assets`: the [MakeHuman system assets](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), released under CC0
- `data`: `src/mpfb/data` from [MPFB 2](https://github.com/makehumancommunity/mpfb2), whose data files are CC0
- `pylib`: Pillow, installed for Blender's Python with `pip install --target`

```sh
blender -b --factory-startup --python scripts/people/build.py -- SOURCES out 0 1 2 --sheet sheet.png
```

`15.webp` is the copier's face, cropped from `assets/art/staff.png`.
