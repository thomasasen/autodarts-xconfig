/* global process */
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {build} from "esbuild";
import {userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";

// Run the exact pre-existing route/context/consumer fixture cases against raw and the
// approved scoped compiler output. No new expectations or fixture relaxation.
test("raw and scoped checkout route/context API and consumers preserve all fixture assertions",async()=>{
 const env={...process.env};delete env.NODE_TEST_CONTEXT;const outputs=[];for(const scoped of [false,true]){const result=await build({stdin:{contents:["x01-checkout-context","x01-checkout-route","modern-x01-surface","x01-feature-logic"].map(name=>`import "./tests/runtime/${name}.test.js";`).join("\n"),resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",target:"node24",write:false,plugins:scoped?userscriptScopedPlugins():[]});
  const child=spawnSync(process.execPath,["--input-type=module","--test-reporter=tap"],{input:result.outputFiles[0].text,encoding:"utf8",timeout:30000,env});assert.equal(child.status,0,child.stdout+child.stderr);const pass=Number(/# pass (\d+)/.exec(child.stdout)?.[1]);assert.ok(pass>=101);assert.match(child.stdout,/# fail 0\b/);assert.match(child.stdout,/# skipped 0\b/);console.log(`checkout fixtures scoped=${scoped} pass=${pass}`);outputs.push([...child.stdout.matchAll(/^ok \d+ - (.+)$/gm)].map(m=>m[1]));}
 assert.ok(outputs[0].length>=101);assert.deepEqual(outputs[0],outputs[1]);
});
