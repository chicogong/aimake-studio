# Third-Party Notices

Aimake (`aimake.cc`) CLI & core runtime is licensed under the MIT License (`MIT`).
Aimake integrates and adapts portions of the following open-source projects and conventions in accordance with their respective license terms.

---

## 1. LLM Wiki Canvas (`llm-wiki-canvas` / `@lwc/core`)

- **Project**: LLM Wiki Canvas (`llm-wiki-canvas`)
- **Version**: 0.2.0
- **Source**: https://github.com/chicogong/llm-wiki-canvas
- **License**: Apache License, Version 2.0 (`Apache-2.0`)
- **Used in**: `src/wiki/lwc-bridge.ts`, `src/wiki/wiki-engine.ts` (Markdown graph compilation, structural diagnostics, OKF v0.2 trust and conformance checks, 0–2 hop topology-bounded context extraction with SHA-256 provenance, governed intake/draft/proposal/review/apply lifecycle, and JSON Canvas / Excalidraw / Mermaid visual export).

### Upstream `NOTICE`

```text
LLM Wiki Canvas
Copyright 2026 chicogong

This product is licensed under the Apache License, Version 2.0.
```

### Apache License, Version 2.0 Notice

Licensed under the Apache License, Version 2.0 (the "License"); you may not use the `llm-wiki-canvas` (`@lwc/core`) software except in compliance with the License. You may obtain a copy of the License at:

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.

Aimake adapts `@lwc/core` via `src/wiki/lwc-bridge.ts` and `src/wiki/wiki-engine.ts` to combine `@lwc/core` graph diagnostics, context bundling, governed proposal workflows, and visual exports with Aimake's local-first LLM Wiki engine and `.deck.md` citation verification.

---

## 2. Qingyan Vault (`qingyan-vault`) Vault Conventions

- **Project**: Qingyan Vault (`qingyan-vault`)
- **Source**: https://github.com/chicogong/qingyan-vault
- **License**: MIT License (`MIT`)
- **Adapted in**: `src/wiki/lwc-bridge.ts`, `src/wiki/wiki-engine.ts` (R0–R3 Agent permission hierarchy, Fact / Inference / Unverified epistemic structure, Obsidian Bases `Overview.base` table convention inspired by `知识总览.base`, vault-level `AGENTS.md` protocol, and read-only layout compatibility for Qingyan Vault directories).

### MIT License

```text
MIT License

Copyright (c) 2026 Qingyan Vault contributors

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
```

---

## 3. UI Icons, Terminal UX, Syntax Highlighting & Diagram Ecosystem

- **Lucide Icons (`lucide`)** — License: ISC (`https://lucide.dev`). Crisp 24x24 `1.5px` stroke vector SVG icon patterns adapted in `src/studio/calm-ui/icons.ts` and the Web Playground.
- **`@clack/prompts`** — License: MIT (`https://github.com/bombshell-dev/clack`). Interactive CLI setup wizard (`aimake wizard`).
- **`picocolors`** — License: ISC (`https://github.com/alexeyraspopov/picocolors`). Zero-overhead ANSI terminal styling.
- **`highlight.js`** — License: BSD-3-Clause (`https://highlightjs.org`). Offline code syntax highlighting inside compiled slides (`src/renderer/html-compiler.ts`).
- **Mermaid (`mermaid`) & Marp / Slidev Syntax Conventions** — License: MIT (`https://mermaid.js.org`, `https://marp.app`, `https://sli.dev`). Flowchart diagram notation (` ```mermaid `) and Markdown slide import compatibility (`src/renderer/importers.ts`, `src/renderer/mermaid-svg.ts`).

---

## 4. Wiki snapshot locking

- `proper-lockfile` 4.1.2. Copyright (c) 2018 Made With MOXY Lda. [MIT License](https://github.com/moxystudio/node-proper-lockfile/blob/master/LICENSE), reproduced above.
- `retry` 0.12.0. Copyright (c) 2011 Tim Koschützki and Felix Geisendörfer. MIT License, reproduced above.
- `graceful-fs` 4.2.12. [Blue Oak Model License 1.0.0](https://blueoakcouncil.org/license/1.0.0).
- `signal-exit` 3.0.7. ISC License, reproduced below.

```text
The ISC License

Copyright (c) 2015, Contributors

Permission to use, copy, modify, and/or distribute this software
for any purpose with or without fee is hereby granted, provided
that the above copyright notice and this permission notice
appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES
OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE
LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES
OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION,
ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## 5. Workspace host configuration parsers

### jsonc-parser

```text
The MIT License (MIT)

Copyright (c) Microsoft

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
```

### smol-toml

```text
Copyright (c) Squirrel Chat et al., All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the
   documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors
   may be used to endorse or promote products derived from this software without
   specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Raster image dimensions for PowerPoint

Aimake reads embedded image dimensions to retain the original aspect ratio of PowerPoint illustrations. [image-size](https://github.com/image-size/image-size)

### image-size 1.2.1

```text
The MIT License (MIT)

Copyright © 2013-Present Aditya Yadav, http://netroy.in

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the “Software”), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

### queue 6.0.2

```text
The MIT License (MIT)
Copyright (c) 2014 Jesse Tane <jesse.tane@gmail.com>

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

### inherits 2.0.4

```text
The ISC License

Copyright (c) Isaac Z. Schlueter

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.
```

## Obsidian note properties reference

The Aimake Wiki Synth skill includes the Obsidian Properties (Frontmatter) Reference from [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills/tree/9c9560a870fd490b0e1a847f2c8401a50e2d931d/plugins/obsidian/skills/obsidian-markdown). Its [MIT license](skills/workspace-presets/aimake-wiki-synth/references/obsidian-LICENSE.txt) accompanies every materialized copy.

## Node.js runtime in the macOS installer

The macOS DMG and ZIP include the official Node.js binary for their target architecture. The distribution’s complete license and third-party notices ship in `Aimake.app/Contents/Resources/Node-LICENSE.txt`. [Node.js release files](https://nodejs.org/dist/v22.23.5/)

## Euclid quasar image

The Euclid image, including its display in the quasar sample cover, is credited to ESA/Euclid/Euclid Consortium/NASA, Wolf et al. 2026. The local JPEG is re-encoded and the illustrated cover crops the field. The photograph and adaptations of it are licensed under [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/). [Original image and credit](https://www.esa.int/media/about-us/directorates/science/euclid/euclid-s-image-of-farthest-quasar).

### Cygnus XL capture on 1 December 2026

The capture photograph in the Cygnus and Clipstral samples is credited to NASA. The retrieval comparison pairs an original paper illustration with the NASA image and preserves the attribution. [Original image and caption](https://www.nasa.gov/blogs/spacestation/2026/12/01/cygnus-xl-cargo-craft-captured-with-robotic-arm/) · [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
