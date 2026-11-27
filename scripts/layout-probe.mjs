import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
const webview = await readFile('src/webview.ts', 'utf8');
const config = webview.match(/mermaid\.initialize\(([\s\S]*?)\);/)[1];
await build({ stdin: { contents: `import mermaid from 'mermaid'; import {presentFlowchart,diagramTypography} from './src/flowchartPresentation.ts'; const {fontSize:diagramFontSize,style:diagramStyle,dimensions:diagramDimensions}=diagramTypography(14); const base=${config}; window.probe=async(source,elk)=>{mermaid.initialize({...base,elk}); const {svg}=await mermaid.render('probe',presentFlowchart(source)); document.body.innerHTML=svg; const style=document.createElement('style');style.textContent=diagramStyle; document.body.append(style);const el=document.querySelector('svg'); el.style.maxWidth='none';el.style.width=el.viewBox.baseVal.width+'px';el.style.height=el.viewBox.baseVal.height+'px';};`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'browser', target: 'chrome120', outfile: 'artifacts/layout/probe.js' });
const browser = await chromium.launch();
const page = await browser.newPage({viewport:{width:1400,height:1200}});
await page.setContent('<body style="margin:24px;background:#383838"></body>');
await page.addScriptTag({path:'artifacts/layout/probe.js'});
const source=(await readFile('samples/renewal.md','utf8')).split('```mermaid')[1].split('```')[0];
const variants={leftdown:{nodePlacementAlignment:'LEFTDOWN'},rightdown:{nodePlacementAlignment:'RIGHTDOWN'},compact:{nodePlacementStrategy:'BRANDES_KOEPF',nodePlacementAlignment:'NONE',straightenEdges:true},balanced:{},simplex:{preset:'depthFirst'},linear:{nodePlacementStrategy:'LINEAR_SEGMENTS',nodePlacementAlignment:'NONE'},leftup:{nodePlacementAlignment:'LEFTUP'},rightup:{nodePlacementAlignment:'RIGHTUP'},legacy:{preset:'legacy'},model:{preset:'modelOrder'}};
const results={};
for(const [name,elk] of Object.entries(variants)) {
 await page.evaluate(async ({source,elk})=>window.probe(source,elk),{source,elk});
 results[name]=await page.evaluate(()=>{
   const edges=Array.from(document.querySelectorAll('.flowchart-link')).map(el=>{
     const points=JSON.parse(atob(el.getAttribute('data-points')));let bends=0,length=0;
     for(let i=1;i<points.length;i++){length+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);if(i<points.length-1){const a=points[i-1],b=points[i],c=points[i+1];if(Math.abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x))>.1)bends++;}}
     return {id:el.id,bends,length:Math.round(length),d:el.getAttribute('d')};
   });
   const nodes=Object.fromEntries(['Active','Notify','Email','Done'].map(id=>{const el=document.querySelector('[id*="flowchart-'+id+'-"]');return[id,{transform:el.getAttribute('transform'),rect:JSON.stringify(el.getBoundingClientRect().toJSON())}];}));
   const svg=document.querySelector('svg');return{bends:edges.reduce((n,e)=>n+e.bends,0),length:edges.reduce((n,e)=>n+e.length,0),bounds:svg.getAttribute('viewBox'),nodes,edges};
 });
 const clip=await page.evaluate(()=>{const svg=document.querySelector('svg').getBoundingClientRect();const active=document.querySelector('[id*="flowchart-Active-"]').getBoundingClientRect();return{x:Math.max(0,svg.x-10),y:Math.max(0,active.y-10),width:Math.min(1350,svg.width+20),height:Math.min(1200,svg.bottom-active.y+20)};});
 await page.screenshot({path:`artifacts/layout/${name}.png`,clip,fullPage:true});
}
await writeFile('artifacts/layout/results.json',JSON.stringify(results,null,2));
for(const [name,r] of Object.entries(results)) console.log(name,JSON.stringify({bends:r.bends,length:r.length,bounds:r.bounds,tail:r.edges.filter(e=>/Notify|Email/.test(e.id)).map(e=>({id:e.id,bends:e.bends,length:e.length}))}));
await browser.close();



