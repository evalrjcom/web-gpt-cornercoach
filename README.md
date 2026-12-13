# Corner Coach Web

Browser edition of [Corner Coach desktop](https://github.com/evalrjcom/rust-gpt-boxingtrainer), based on its v0.3.0 simulation. The upstream lesson and simulation modules are copied unchanged from [eb1661e](https://github.com/evalrjcom/rust-gpt-boxingtrainer/commit/eb1661e06ebfd2829e0acc8dc9a9b2d80e126c75). This is a same-owner adaptation; upstream had no LICENSE file at the inspected path, so no new license grant is asserted.

**Expected site:** https://evalrjcom.github.io/web-gpt-cornercoach/

## Features

19 lessons, three drills, four timed challenge stages, adaptive timing, original Rust scoring and medals, replay, missed-rep review, aligned ghost, replay loop marks and retry, timing heatmap, four schematic camera views, orthodox/southpaw, touch and keyboard controls, remapping, browser speech synthesis and local best scores. No backend, credentials, webcam or microphone are required. This is a virtual timing simulator, not real-world technique assessment or AI vision.

The FLTK arena renderer, bundled voice clips, native profile files and exact desktop replay UI are not ported: the browser uses a Canvas renderer, localStorage and system browser speech instead. Audio availability depends on the browser. The web app uses raw WebAssembly exports and JSON snapshots; no JS build dependencies.

## Local build

```sh
rustup target add wasm32-unknown-unknown
cargo test
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/cornercoach_web.wasm site/
node tests/smoke.mjs
python3 -m http.server 8000 --directory site
```

Open http://localhost:8000. Do not open the HTML directly from the filesystem because WASM uses fetch.

## GitHub Pages

In repository Settings → Pages → Build and deployment, choose **GitHub Actions** as source once. Run the Build and deploy Corner Coach workflow or push to main. The workflow tests the core, compiles WASM, smoke-tests exports, and publishes the site directory. Build artifact cornercoach-web is available independently of deployment. No token or secret is needed after Pages is enabled.

## Controls

J/K jab/cross, U/I hooks, N/M uppercuts, W/S forward/back, A/D side steps, F pivot, H guard, Q/E slips, Z bob, C weave. Space play/pause (focused buttons retain native keyboard activation), 1–4 camera, F6/F7 marks, F8 retry. Touch controls mirror the keyboard. Switching exercises resets the active round. Closing the tab or hiding it pauses play. Personal records are saved in this browser only.

## Upstream sync

Review upstream changes before updating src/lesson.rs and src/sim.rs; rerun Rust tests and WASM smoke tests. Browser UI lives in site/ and the bridge in src/lib.rs.

## v0.2.0 — articulated boxer renderer

The Canvas renderer projects metre-scale 3D skeletons with two-link inverse kinematics, separate hip and shoulder rotation, articulated punch paths, slips, bobs, weaves, footwork, gloves and shaded kit. Four camera projections use the same pose data. All motion remains procedural and illustrative, not motion-captured or biomechanically validated. Run `node tests/pose.mjs` for fixed limb-length, pose and finite-coordinate rendering checks.

## v0.2.1 — beginner-first lessons and glove alignment

Learn opens on high guard, progresses through footwork, individual punches and defensive movements, and introduces combinations last. Solo lessons hide the partner. Previous/Next buttons traverse the curriculum; move keys or touch pads demonstrate individual techniques in Learn. New profiles start at 0.65×. Glove cuffs attach to the wrist and knuckles extend away from the elbow, with mirrored thumb silhouettes in all views including ghost replay. The renderer remains procedural; visual accuracy requires browser review.

## v0.3.0 — Studio 3D

The default renderer is a locally bundled, pinned Three.js WebGL studio with original procedural athlete meshes, articulated limb segments, modeled faces, 3D wrist-aligned gloves, boxing apparel, directional lighting, floor shadows and four perspectives. No externally hosted models or animation assets are used. Run `npm install --ignore-scripts && npm run vendor` before starting the local HTTP server. A compatibility Canvas renderer remains available on unsupported GPUs. These are procedural rigid-part models, not scanned athletes, skinned commercial meshes or motion-captured animation; the browser and device visual quality still requires manual verification. Three.js MIT license ships with the generated vendor files.

## v0.3.1 — numbered combinations
1 jab, 2 cross, 3 lead hook, 4 rear hook, 5 lead uppercut, 6 rear uppercut. Learn includes eight numbered solo sequences with highlighting, seeking, slow motion and optional spoken calls. Number keys trigger punches; F1–F4 select cameras. These demonstrations do not alter Rust scoring.
