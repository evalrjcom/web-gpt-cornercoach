import assert from "node:assert/strict";
import {createStudio} from "../site/studio3d.mjs";
import * as T from "../site/vendor/three.module.js";
assert.equal(typeof createStudio,"function");
assert.equal(T.REVISION,"179");
console.log("Local Three.js module and studio renderer import passed");
