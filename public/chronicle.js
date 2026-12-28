import {lifeValue} from "./story.js?v=10.2";
import {drawScene,drawCastle,W,H,BY_ID} from "./environment.js?v=10.2";

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
// Refuse to silently omit history. Founding is sequence 1; the latest committed
// public snapshot gives the exact archive cutoff, even if another runner continues.
export function verifyArchive(events,cutoff){
 if(!Number.isSafeInteger(cutoff)||cutoff<1||events.length!==cutoff)
  throw Error("The saved archive is incomplete. Wait for a successful save and try again.");
 for(let i=0;i<events.length;i++)if(events[i].seq!==i+1||!events[i].frame?.world)
  throw Error("The archive contains a missing or invalid event. No partial download was produced.");
 return events;
}
export function verifyHighlights(records,seqs,cutoff){
 if(!records.length||records.length!==seqs.length||records.length>32||!Number.isSafeInteger(cutoff)||records.some((e,i)=>e.seq!==seqs[i]||e.seq>cutoff||(i&&e.seq<=records[i-1].seq)||!e.frame?.world))throw Error("The selected highlights are incomplete or invalid. No partial video was produced.");
 return records;
}
export function exportJSON(events,name){download(new Blob([JSON.stringify(events,null,2)],{type:"application/json"}),name+".json")}
export function eventDuration(e){return e.type==="ending"?6000:Math.max(2800,Math.min(6500,String(e.text).split(/\s+/).length*240+1000))}
function wrapped(c,text,width){
 const lines=[];let row="";
 for(const word of String(text).split(/\s+/)){
  if(c.measureText(word).width>width){if(row){lines.push(row);row=""}let piece="";for(const ch of word){if(piece&&c.measureText(piece+ch).width>width){lines.push(piece);piece=ch}else piece+=ch}row=piece;continue}
  const next=(row+" "+word).trim();if(row&&c.measureText(next).width>width){lines.push(row);row=word}else row=next;
 }
 if(row)lines.push(row);return lines;
}
export function drawReplayFrame(c,e,index,total,title,time=0,base=null){
 const w=e.frame,world=w.world;
 c.fillStyle="#111b16";c.fillRect(0,0,1280,720);c.fillStyle="#1e2b22";c.fillRect(0,0,1280,78);
 c.fillStyle="#e4c691";c.font="bold 25px Georgia";c.fillText("BATTLEWORLD",26,34);
 c.fillStyle="#d1d6c8";c.font="16px sans-serif";c.fillText(title.slice(0,64),26,59);
 c.textAlign="right";c.fillStyle="#e4c691";c.font="bold 17px sans-serif";c.fillText("DAY "+e.day+"  •  HIGHLIGHT "+(index+1)+" / "+total,1252,34);c.fillStyle="#a6b4a5";c.font="13px sans-serif";c.fillText("Kingdom highlight reel",1252,58);c.textAlign="left";
 const scale=Math.min(844/W,555/H),x=20,y=91;c.save();c.translate(x,y);c.scale(scale,scale);drawScene(c,w,{time,alpha:1,base});c.restore();
 c.strokeStyle="#556550";c.lineWidth=1;c.strokeRect(x-.5,y-.5,W*scale+1,H*scale+1);
 c.fillStyle="#26372a";c.fillRect(882,90,378,595);c.strokeStyle="#51654c";c.strokeRect(882.5,90.5,377,594);
 c.fillStyle="#e2be81";c.font="bold 14px sans-serif";c.fillText(String(e.type).toUpperCase(),901,124);
 let font=23,lines;do{c.font=font+"px Georgia";lines=wrapped(c,e.text,340);if(lines.length*(font+7)<=405||font<=14)break;font--}while(true);
 c.fillStyle="#f0eadb";lines.forEach((line,i)=>c.fillText(line,901,164+i*(font+7)));
 c.fillStyle="#17261c";c.fillRect(901,585,340,79);
 c.font="15px sans-serif";c.fillStyle="#c9d3c1";c.fillText("Life "+Math.round(lifeValue(w))+"%    •    Food "+world.food,915,609);c.fillText("King: "+(BY_ID[w.king]?.short||"Vacant")+"    •    "+w.status,915,637);
 c.fillStyle="#afbdac";c.font="14px sans-serif";c.fillText("Recorded event "+e.seq+"  ·  "+(e.actor?BY_ID[e.actor]?.name||e.actor:"Kingdom"),20,678);
 c.fillStyle="#354436";c.fillRect(20,703,1240,5);c.fillStyle="#d8b678";c.fillRect(20,703,1240*(index+1)/total,5);
}
export async function exportVideo(events,name,progress=()=>{},{signal,title=name}={}){
 if(!events.length)throw Error("There are no recorded events yet.");
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)throw Error("Video encoding is unavailable in this browser. Use Chrome or Edge, or export JSON.");
 signal?.throwIfAborted();
 const canvas=document.createElement("canvas");canvas.width=1280;canvas.height=720;const c=canvas.getContext("2d");const base=document.createElement("canvas");base.width=W;base.height=H;drawCastle(base.getContext("2d"));
 const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/mp4","video/webm"].find(m=>MediaRecorder.isTypeSupported(m));
 if(!mime)throw Error("No supported video recording format.");
 const stream=canvas.captureStream(15);let rec,problem=null;const chunks=[];
 try{
  rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1600000});
  const finished=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>resolve(new Blob(chunks,{type:mime}));rec.onerror=()=>{problem=Error("Video recording failed.");reject(problem)}});
  // Mark rejection handled immediately; the error is surfaced from the render loop.
  finished.catch(()=>{});
  drawReplayFrame(c,events[0],0,events.length,title,0,base);rec.start(1000);
  for(let i=0;i<events.length;i++){
   const e=events[i],duration=eventDuration(e);let elapsed=0,previous=performance.now();
   do{
    signal?.throwIfAborted();if(problem)throw problem;
    if(document.hidden){if(rec.state==="recording")rec.pause();while(document.hidden){signal?.throwIfAborted();if(problem)throw problem;await wait(200)}if(rec.state==="paused")rec.resume();previous=performance.now()}
    const now=performance.now();elapsed+=Math.min(200,now-previous);previous=now;
    drawReplayFrame(c,e,i,events.length,title,elapsed/1000,base);await wait(100);
   }while(elapsed<duration);
   progress(i+1,events.length);
  }
  signal?.throwIfAborted();rec.stop();const blob=await finished;signal?.throwIfAborted();
  if(!blob.size)throw Error("The browser produced an empty recording. Try another browser.");
  download(blob,name+(mime.includes("mp4")?".mp4":".webm"));
 }finally{if(rec&&rec.state!=="inactive")rec.stop();stream.getTracks().forEach(t=>t.stop())}
}
