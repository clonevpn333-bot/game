import sys, struct, numpy as np, xatlas
b = open(sys.argv[1], 'rb').read(); n, t = struct.unpack('ii', b[:8]); v = np.frombuffer(b, np.float32, n * 6, 8).reshape(-1, 6); f = np.frombuffer(b, np.int32, t, 8 + n * 24).reshape(-1, 3).astype(np.uint32); S = int(sys.argv[3])
a = xatlas.Atlas(); a.add_mesh(v[:, :3].copy(), f, v[:, 3:].copy()); c = xatlas.ChartOptions(); c.max_iterations = 2; c.max_cost = 4.0; p = xatlas.PackOptions(); p.resolution = S; p.padding = 3; p.bilinear = True; p.create_image = False; a.generate(c, p); m, i, u = a[0]
open(sys.argv[2], 'wb').write(struct.pack('ii', len(m), i.size) + m.astype(np.int32).tobytes() + u.astype(np.float32).tobytes() + i.astype(np.int32).tobytes())
