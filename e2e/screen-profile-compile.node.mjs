/* global process */
import test from "node:test";
import assert from "node:assert/strict";
import {Buffer} from "node:buffer";
import {buildScreenProfileStyle} from "../src/features/themes/game-layout/screen-profiles.js";
import {spawnSync} from "node:child_process";
import {build} from "esbuild";
import {userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";

// Run the exact pre-existing screen layout consumer fixture cases against raw and the
// approved scoped compiler output. No new expectations or fixture relaxation.
test("raw and scoped screen layout profile API and consumers preserve all fixture assertions",async()=>{
 const env={...process.env};delete env.NODE_TEST_CONTEXT;const outputs=[];for(const scoped of [false,true]){const result=await build({stdin:{contents:["theme-game-layout"].map(name=>`import "./tests/runtime/${name}.test.js";`).join("\n"),resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",target:"node24",write:false,plugins:scoped?userscriptScopedPlugins():[]});
  const child=spawnSync(process.execPath,["--input-type=module","--test-reporter=tap"],{input:result.outputFiles[0].text,encoding:"utf8",timeout:30000,env});assert.equal(child.status,0,child.stdout+child.stderr);const pass=Number(/# pass (\d+)/.exec(child.stdout)?.[1]);assert.ok(pass>=49);assert.match(child.stdout,/# fail 0\b/);assert.match(child.stdout,/# skipped 0\b/);console.log(`screen layout fixtures scoped=${scoped} pass=${pass}`);outputs.push([...child.stdout.matchAll(/^ok \d+ - (.+)$/gm)].map(m=>m[1]));}
 assert.ok(outputs[0].length>=49);assert.deepEqual(outputs[0],outputs[1]);
});

test("compiled screen profile style is byte identical",async()=>{const result=await build({stdin:{contents:'export {buildScreenProfileStyle} from "./src/features/themes/game-layout/screen-profiles.js";',resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",write:false,plugins:userscriptScopedPlugins()});const module=await import("data:text/javascript;base64,"+Buffer.from(result.outputFiles[0].text).toString("base64"));assert.equal(module.buildScreenProfileStyle(),buildScreenProfileStyle());});
