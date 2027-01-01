## Bundled components and artwork

Pixel Lab draws its sprites, scenery and interface icons in TypeScript and synthesizes sound effects with Web Audio. The screenshots and GIFs show the game. The local Jersey 10 Latin regular WOFF2 file comes from Fontsource and carries the SIL Open Font License below. The implementation references in the development guide are separate from the distributed assets.

The runtime inventory includes the entire production dependency tree, including type declarations and command-line dependencies that may not appear in the browser. The build bundles and minifies JavaScript and CSS and inlines the font. The upstream packages retain their own licenses.

### Grid Engine

Grid Engine by Johannes Baum is distributed under Apache-2.0. Its prebuilt ESM file includes dependencies. The [upstream lock at the published revision](https://github.com/Annoraaq/grid-engine/blob/9ac80e7614f3091f46cd6646baec39c8dfc3745a/package-lock.json) lists Mnemonist 0.40.3, Obliterator 2.0.5, RxJS 7.8.2, tslib 2.8.1 and tiled-property-flattener 1.1.1. The latter embeds [Lodash 4.17.21](https://registry.npmjs.org/lodash/4.17.21), including the Underscore credit. The corresponding license files for the differing versions match the installed texts below.

[tiled-property-flattener](https://github.com/rui-han-crh/tiled-property-flattener/tree/8a5b46b086d29061104041ea00e1e10d987fdcad) declares MIT and names Chen Ruihan (rui-han-crh) as author. The published package and source revision omit a standalone license and copyright line. The standard MIT terms below apply according to the manifest. Confirm the exact attribution with upstream.

### Phaser

Phaser Studio Inc. (2013–2026). The published [Phaser sources](https://github.com/phaserjs/phaser/tree/9f731d47793056e282de17b0dc09deed0aba9ca9/src) credit the following additional contributors. Their MIT notices use the MIT permission and disclaimer below.

- Median — Copyright 2021 RoboWhale
- PhysicsEditorParser — Copyright 2018 CodeAndWeb GmbH
- HashSimplex and noise shaders — Copyright (c) 2021 Stefan Gustavson and Ian McEwan
- Matter.js Common — Copyright (c) Minko Gechev (MIT license)
- Matter.js Vertices — Copyright (c) Paul Bourke (use permitted)

Other included notices cover Matter.js, Earcut, Simplify.js, the RBush fork and Quickselect, line-circle collision and SVG conversion. For Phaser adaptations, the references identify the source of the notice. They do not assert an exact fork version.

#### [RBush](https://registry.npmjs.org/rbush/2.0.2)

~~~~text
MIT License

Copyright (c) 2016 Vladimir Agafonkin

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
~~~~

#### [Quickselect](https://registry.npmjs.org/quickselect/1.1.1)

~~~~text
ISC License

Copyright (c) 2018, Vladimir Agafonkin

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.
~~~~

#### [Line-circle collision](https://github.com/mattdesl/line-circle-collision/blob/master/LICENSE.md)

~~~~text
The MIT License (MIT)
Copyright (c) 2014 Matt DesLauriers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE
OR OTHER DEALINGS IN THE SOFTWARE.
~~~~

#### [Gavin Kistner’s SVG conversion in Matter.js (upstream modifications to formatting and naming)](https://phrogz.net/js/_ReuseLicense.txt)

~~~~text
Copyright (c), Gavin Kistner (!@phrogz.net)
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions
are met:

1) Redistributions of source code must retain the above copyright
   notice verbatim, and this list of conditions and the following
   disclaimer, either verbatim or through the inclusion of this
   file's url.

2) Redistributions in binary form must reproduce the above copyright
   notice, this list of conditions and the following disclaimer in
   the documentation and/or other materials provided with the
   distribution.

3) You must include in the source code a description of any
   modifications made to the code (including bugfixes).

Neither the names of Gavin Kistner, Refinery Inc., Anark Inc.,
NVIDIA Corporation, nor the names of its contributors may be used to
endorse or promote products derived from this software without
specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS
FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT,
INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING,
BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT
LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN
ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.
~~~~

## Tooling supplements

The documentation tour was encoded with [gifenc 1.0.3](https://registry.npmjs.org/gifenc/1.0.3) by Matt DesLauriers (MIT). Only its output is distributed. The CI workflow uses GitHub’s checkout, setup-node, upload-pages-artifact and deploy-pages actions. These tools and downloaded browser binaries are external to the game.

[stackback 0.0.2](https://registry.npmjs.org/stackback/0.0.2) declares MIT and lists Roman Shtylman as author. No standalone MIT file or separate project copyright line was supplied. See the MIT terms above. Confirm the attribution with upstream. The V8 notice from formatstack.js is reproduced separately.

[Polka URL](https://github.com/lukeed/polka/blob/02cbdb529ddca0a9f3d225e2abb2931924219cc3/license) and [sirv](https://github.com/lukeed/sirv/blob/1135207e92c40354543cbd15c763c7a61d79d432/license) omit the standalone text from their packages. The two repositories supply the same license.

#### [@polka/url and sirv](https://github.com/lukeed/sirv/blob/1135207e92c40354543cbd15c763c7a61d79d432/license)

~~~~text
The MIT License (MIT)

Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (https://lukeed.com)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
~~~~

#### [Optional Windows process timer](https://registry.npmjs.org/napi-windows-process-start-time/0.1.0)

~~~~text
MIT License

Copyright (c) 2026 napi-windows-process-start-time contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
~~~~

#### [Optional macOS file watcher](https://registry.npmjs.org/fsevents/2.3.3)

~~~~text
MIT License
-----------

Copyright (C) 2010-2020 by Philipp Dunkel, Ben Noordhuis, Elan Shankar, Paul Miller

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

~~~~
