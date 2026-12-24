"""A contact sheet to judge the cast by, without starting the game."""
import bpy, math, os
import numpy as np

MOODS = [{}, {'smile': 1, 'open': .35, 'squint': .3}, {'brow_down': 1, 'teeth': .7, 'open': .4, 'sneer': .6}, {'wide': 1, 'brow_up': 1, 'open': .8, 'worry': .5}]
def render(made, path, faces):
    names = [f[0] for f in faces]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    for col, (i, (P, N, uv, tri, soft, morphs, atlas, J)) in enumerate(made.items()):
        f = path + '.%02d.png' % i; atlas.save(f); img = bpy.data.images.load(f)
        mat = bpy.data.materials.new('m%d' % i); mat.use_nodes = True; nt = mat.node_tree; bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; img.alpha_mode = 'CHANNEL_PACKED'
        nt.links.new(t.outputs[0], bsdf.inputs['Base Color']); nt.links.new(t.outputs[1], bsdf.inputs['Alpha']); bsdf.inputs['Roughness'].default_value = .55
        for row, mood in enumerate(MOODS):
            Q = P.copy()
            for n, m in mood.items(): hit, dP, _ = morphs[names.index(n)]; Q[hit] += dP * m
            Q = Q - [0, J[4][1] - .03, 0]; tri = tri[(P[tri][:, :, 1].min(1) > J[2][1] - .06) & (abs(P[tri][:, :, 0]).max(1) < .16)]; me = bpy.data.meshes.new('p'); me.from_pydata([(a[0], -a[2], a[1]) for a in Q], [], tri.tolist()); u = me.uv_layers.new()
            u.data.foreach_set('uv', np.stack([uv[tri.ravel()][:, 0], 1 - uv[tri.ravel()][:, 1]], 1).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(tri)); me.materials.append(mat)
            o = bpy.data.objects.new('p', me); o.location = (col * .30, 0, -row * .30); o.rotation_euler = (0, 0, [0, -.35, .35, 0][row]); sc.collection.objects.link(o)
            c = bpy.data.objects.new('cut', None)
    n = len(made); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); co.location = ((n - 1) * .15, -4, -.45); co.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(co); sc.camera = co
    for loc, e, s in (((-2, -3, 2.5), 90, 1.5), ((3 + n * .6, -2.5, 1.5), 60, 2.5)):
        l = bpy.data.lights.new('l', 'SUN'); l.energy = e / 30; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (math.radians(52), 0, math.radians(-35 if loc[0] < 0 else 40)); sc.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.25, .27, .3, 1)
    sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'Standard'; cell = 400; sc.render.resolution_x = int(cell * max(n, 1)); sc.render.resolution_y = cell * 4; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = n * .30
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
