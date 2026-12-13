import {mkdir,copyFile} from "node:fs/promises";
await mkdir("site/vendor",{recursive:true});
for(const name of ["three.module.js","three.core.js"])await copyFile("node_modules/three/build/"+name,"site/vendor/"+name);
await copyFile("node_modules/three/LICENSE","site/vendor/THREE-LICENSE.txt");
