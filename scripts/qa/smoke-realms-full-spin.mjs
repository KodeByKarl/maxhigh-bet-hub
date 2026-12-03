import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {chromium} from '../../output/production-browser-tools/node_modules/playwright/index.mjs';
const queue=JSON.parse(execFileSync(process.execPath,['scripts/qa/realms-overhaul.mjs','list'],{encoding:'utf8'}));
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('output/realms-full-spin/gallery.html')).href);
 await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())));
 await page.screenshot({path:'output/realms-full-spin/all-containers.png',fullPage:true});
 const home=await page.goto('http://localhost:8080/',{waitUntil:'networkidle',timeout:60000});assert.equal(home.status(),200);
 const images=await page.evaluate(ids=>Promise.all(ids.map(async id=>{const img=new Image();img.src=`/images/controls/realms-full-spin/${id}-v1.webp`;await img.decode();return {id,width:img.naturalWidth,height:img.naturalHeight}})),queue.map(([id])=>id));
 assert.equal(images.length,22);assert.ok(images.every(i=>i.width>0&&i.height>0));assert.deepEqual(errors,[]);
 const health=await page.request.get('http://localhost:8080/api/health');assert.equal(health.status(),200);
 fs.writeFileSync('output/realms-full-spin/live-smoke.json',JSON.stringify({frontend:home.status(),backend:health.status(),images,errors},null,2));
 console.log('PASS: all 22 complete spin-container images decode in the live app; frontend/backend 200');
}finally{await browser.close()}
