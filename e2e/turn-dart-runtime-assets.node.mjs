/* global document, Image, window */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright";
import { TURN_DART_ASSET_FILES, TURN_DART_RUNTIME_FILES } from "../src/shared/turn-dart-assets.manifest.js";

test("bundled turn dart registry decodes every image offline with exact dimensions, opaque pixels and alpha (composite delta <=1)",{timeout:45000},async()=>{
  const bundle=await build({entryPoints:["src/shared/feature-assets.browser.js"],bundle:true,format:"iife",globalName:"DartAssets",write:false,platform:"browser",loader:{".png":"dataurl",".jpg":"dataurl",".webp":"dataurl",".mp3":"dataurl"}});
  const browser=await chromium.launch({headless:true,args:["--mute-audio"]});
  try {
    const page=await browser.newPage({viewport:{width:1024,height:600}});
    const requests=[],errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",route=>{requests.push(route.request().url());return route.abort();});
    await page.setContent("<html><body></body></html>");
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    for(const [key,file] of Object.entries(TURN_DART_ASSET_FILES)){
      const png=await readFile(path.join("src","assets","turn-darts",file));
      const expected=await readFile(path.join("src","assets","turn-darts",TURN_DART_RUNTIME_FILES[key]));
      const originalSource="data:image/png;base64,"+png.toString("base64");
      const optimizedSource="data:image/webp;base64,"+expected.toString("base64");
      const outcome=await page.evaluate(async({key,originalSource,optimizedSource})=>{
        const runtimeSource=window.DartAssets.resolveTurnDartAsset(key);
        if(runtimeSource!==optimizedSource)throw new Error(key+": runtime source mismatch");
        const load=async(src)=>{const img=new Image();img.src=src;await img.decode();return img;};
        const original=await load(originalSource),runtime=await load(runtimeSource);
        const canvas=document.createElement("canvas");
        canvas.width=original.naturalWidth;canvas.height=original.naturalHeight;
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        ctx.drawImage(original,0,0);
        const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(runtime,0,0);
        const b=ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let differences=0,alphaDifferences=0,opaqueDifferences=0,maxPremultipliedError=0;
        for(let i=0;i<a.length;i+=4){
          if(a[i+3]!==b[i+3])alphaDifferences++;
          for(let c=0;c<3;c++)if(a[i+c]!==b[i+c]){
            differences++;
            if(a[i+3]===255||b[i+3]===255)opaqueDifferences++;
            maxPremultipliedError=Math.max(maxPremultipliedError,Math.abs(a[i+c]*a[i+3]/255-b[i+c]*b[i+3]/255));
          }
        }
        const composite=background=>{
          ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(original,0,0);
          const left=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(runtime,0,0);
          const right=ctx.getImageData(0,0,canvas.width,canvas.height).data;
          let max=0;for(let i=0;i<left.length;i++)max=Math.max(max,Math.abs(left[i]-right[i]));return max;
        };
        return {original:[original.naturalWidth,original.naturalHeight],runtime:[runtime.naturalWidth,runtime.naturalHeight],differences,alphaDifferences,opaqueDifferences,maxPremultipliedError,blackCompositeMax:composite("#000"),whiteCompositeMax:composite("#fff"),checkedPixels:canvas.width*canvas.height};
      },{key,originalSource,optimizedSource});
      assert.deepEqual(outcome.runtime,outcome.original,key);
      assert.equal(outcome.alphaDifferences,0,key);assert.equal(outcome.opaqueDifferences,0,key);assert.ok(outcome.blackCompositeMax<=1 && outcome.whiteCompositeMax<=1,key+": "+JSON.stringify(outcome));
      assert.deepEqual(outcome.original,[png.readUInt32BE(16),png.readUInt32BE(20)],key);
      console.log(JSON.stringify({key,...outcome}));
    }
    assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  }finally{await browser.close();}
});
