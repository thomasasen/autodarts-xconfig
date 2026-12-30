/* global process, document, window */
import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {createHash} from "node:crypto";
import {USERSCRIPT_ASSET_LOADERS,USERSCRIPT_BROWSER_TARGETS,USERSCRIPT_MINIFY_WHITESPACE,userscriptScopedPlugins} from "../scripts/userscript-build-config.mjs";

test("the 16 additional non-media xConfig transforms preserve exact browser DOM, PNG and config behavior",{timeout:90000},async()=>{
 const source='import {buildShellContent} from "./src/features/xconfig-ui/shell-view.js";import {styleText} from "./src/features/xconfig-ui/shell-style.js";import {featureCatalog} from "./src/shared/feature-catalog.js";import {getFeatureConfigSpec} from "./src/config/feature-config-spec.js";import {normalizeRuntimeConfig} from "./src/config/runtime-config.js";import {createSettingsExport,analyzeSettingsImport,summarizeSettingsImport} from "./src/config/config-transfer.js";import {xconfigDescriptors} from "./src/features/xconfig-ui/descriptors.js";window.audit={normalizeRuntimeConfig,createSettingsExport,analyzeSettingsImport,summarizeSettingsImport,xconfigDescriptors,buildShellContent,styleText,features:featureCatalog.map(f=>({...f,enabled:false,mounted:false,config:getFeatureConfigSpec(f.configKey)?.normalizeConfig()??{}}))};';
 const cfg={stdin:{contents:source,resolveDir:process.cwd()},bundle:true,format:"iife",write:false,platform:"browser",target:USERSCRIPT_BROWSER_TARGETS,charset:"utf8",legalComments:"none",minifyWhitespace:USERSCRIPT_MINIFY_WHITESPACE,loader:USERSCRIPT_ASSET_LOADERS};
 // Baseline retains the independently accepted shell-view transform, but
 // intercepts the 16 new modules before the current compile plugin runs.
 const baseline={name:"baseline-shell-only",setup(b){b.onLoad({filter:/[\\/]src[\\/]features[\\/]xconfig-ui[\\/](?:copy|action-controller|index|theme-background|render-controller|descriptors|update-check|autodarts-dart-designer-controller|shell-style|turn-score-preview-adapter|lifecycle-controller|layout-utils|feature-card-preview)\.js$/},async a=>({contents:await readFile(a.path,"utf8"),loader:"js",resolveDir:a.path.replace(/[\\/][^\\/]+$/,"")}));b.onLoad({filter:/[\\/]src[\\/]config[\\/](?:feature-config-spec|runtime-config|config-transfer)\.js$/},async a=>({contents:await readFile(a.path,"utf8"),loader:"js",resolveDir:a.path.replace(/[\\/][^\\/]+$/,"")}));}};
 const builds=await Promise.all([build({...cfg,plugins:[baseline,...userscriptScopedPlugins()]}),build({...cfg,plugins:userscriptScopedPlugins()})]);
 const browser=await chromium.launch({headless:true,args:["--mute-audio"]}),pages=[],errors=[],network=[];
 try{
  for(const x of builds){const p=await browser.newPage({viewport:{width:1280,height:1000},reducedMotion:"reduce"});pages.push(p);p.on("pageerror",e=>errors.push(e.message));await p.route("**/*",r=>{network.push(r.request().url());return r.abort()});await p.setContent('<!doctype html><section id="ad-xconfig-panel-host"></section>');await p.addScriptTag({content:x.outputFiles[0].text});await p.evaluate(()=>{const s=document.createElement("style");s.textContent=window.audit.styleText;document.head.append(s);document.querySelector("#ad-xconfig-panel-host").style.display="block";});}
  const ids=await pages[0].evaluate(()=>["",...window.audit.features.filter(f=>f.featureKey!=="board-surround").map(f=>f.featureKey)]);assert.equal(ids.length,29);
  const hash=x=>createHash("sha256").update(x).digest("hex");
  for(const id of ids){const data=[];for(const p of pages){await p.evaluate(id=>{const a=window.audit;document.querySelector("#ad-xconfig-panel-host").replaceChildren(a.buildShellContent(document,{activeSettingsFeatureKey:id,updateStatus:{},settingsTransfer:{}},a.features));},id);await p.evaluate(async()=>{await document.fonts.ready;await Promise.race([Promise.all([...document.images].filter(img=>img.loading!=="lazy").map(img=>img.decode().catch(()=>{}))),new Promise(r=>window.setTimeout(r,350))]);});const dom=await p.locator("#ad-xconfig-panel-host").evaluate(n=>n.outerHTML),png=await p.screenshot({animations:"disabled"});data.push([hash(dom),hash(png)]);}
   assert.deepEqual(data[0],data[1],"DOM/pixels differ for "+(id||"overview"));}
  const configOutputs=[];for(const p of pages)configOutputs.push(await p.evaluate(()=>{
   const a=window.audit,opts={exportedAt:"2026-12-30T12:00:00Z",appVersion:"3.13.0",descriptors:a.xconfigDescriptors};
   const fixtures=[{}, {miniGolf:{enabled:true,boardIp:"127.0.0.1"}}, {miniGolf:{enabled:"invalid",boardIp:"bad"},xconfig:{enabled:null}}, {miniGolf:{enabled:true},retroCombat:{enabled:true},vaultCracker:{enabled:true},cannonClash:{enabled:true}}];
   return fixtures.map(raw=>{const normalized=a.normalizeRuntimeConfig(raw),exported=a.createSettingsExport(normalized,opts),merge=a.analyzeSettingsImport(exported.payload,{}, {...opts,mode:"merge"}),replace=a.analyzeSettingsImport(exported.payload,{}, {...opts,mode:"replace"}),invalid=a.analyzeSettingsImport("invalid-json",raw,opts);return {normalized,exported,merge,replace,invalid,summary:a.summarizeSettingsImport(merge.report)};});
  }));assert.deepEqual(configOutputs[0],configOutputs[1]);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);assert.ok(builds[1].outputFiles[0].contents.length<builds[0].outputFiles[0].contents.length);
 }finally{await browser.close();}
});
