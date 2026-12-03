# From ThreeUI

The files in this folder are adapted from [ThreeUI Community](https://github.com/MengTo/threeui) 1.2.0 by Meng To, under the MIT license in `LICENSE`.

| File | Adapted from | What changed |
| --- | --- | --- |
| `sheetScene.ts` | `src/shaders/woven-cloth/woven-cloth-washi.html` (Woven Cloth, washi) | The Verlet sheet is kept. It is now a module that uses the `three` package instead of a page in an iframe with three.js from a CDN. It hangs on a wall from two pins that can be pulled out, it is stiffer, and it is lit as flat paper. |
| `sheetArt.ts` | the same file | The torn lower edge and the paper fibres are kept. The artwork is Relay's. |
| `gridInk.ts` | `src/shaders/dot-matrix` (Dot Matrix Background) | The pulsing dot grid is kept, in plain WebGL instead of three.js. The dots sit on the crossings of the squared paper, in the paper's blue, and only near a moving pointer. |

The published `@designcodeio/threeui` package is not a dependency: most of its components are iframes with inline scripts, which this site's Content-Security-Policy refuses, and it brings two more copies of three.js.
