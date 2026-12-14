# Vendored library

| Field | Value |
| --- | --- |
| Name | three.js (classic UMD build, minified; exposes `window.THREE`) |
| Version | 0.159.0 |
| File | `three.0.159.0.min.js` |
| Source | https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js |
| sha256 | `7b1c5d75b28d9de15042e2b374f83566d8c7146697af8fdeb4558b0fb528a585` |
| License | MIT — see `LICENSE-three.txt` (from https://cdn.jsdelivr.net/npm/three@0.159.0/LICENSE) |

Used only by the artboards in `design/home/` to render the voxel diorama. It fetches nothing at runtime.

Why the classic build and not the ES module: the design canvas serves artboards in a sandbox without
`allow-same-origin`, so the page has an opaque origin. Module imports are CORS requests and the canvas
sends no CORS headers, so an ES-module import fails there; a classic `<script src>` does not need CORS.
r159 is the last three.js release that ships the classic build.
