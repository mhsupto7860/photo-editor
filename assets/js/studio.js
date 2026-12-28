(function(){
  "use strict";
  const qs=s=>document.querySelector(s), qsa=s=>Array.from(document.querySelectorAll(s));
  const photo=qs("#photoCanvas"), overlay=qs("#studioOverlay"), wrap=qs("#canvasWrap"), fileInput=qs("#fileInput"), cropBox=qs("#studioCropBox");
  if(!photo||!overlay||!wrap)return;
  const octx=overlay.getContext("2d");
  let mode="none", drawing=false, cropStart=null, cropRect=null, strokes=[], redoMarks=[], captions=[], noise=null;
  let frame="none", vignette=0, grain=0, brush=12, brushColor="#ff3d71";
  function tell(s){const t=qs("#toast");if(!t)return;t.textContent=s;t.classList.add("show");clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove("show"),2400);}
  function dims(){return {w:photo.width,h:photo.height};}
  function syncOverlaySize(preserve=true){
    const d=dims();if(!d.w||!d.h)return;
    if(overlay.width!==d.w||overlay.height!==d.h){
      let copy=null;if(preserve&&overlay.width&&overlay.height){copy=document.createElement("canvas");copy.width=overlay.width;copy.height=overlay.height;copy.getContext("2d").drawImage(overlay,0,0);}
      overlay.width=d.w;overlay.height=d.h;if(copy)octx.drawImage(copy,0,0,d.w,d.h);
    }
    overlay.style.left=photo.offsetLeft+"px";overlay.style.top=photo.offsetTop+"px";
    overlay.style.width=photo.getBoundingClientRect().width+"px";overlay.style.height=photo.getBoundingClientRect().height+"px";
    updateCropBox();
  }
  function point(e){const r=photo.getBoundingClientRect(),d=dims();return{x:Math.max(0,Math.min(d.w,(e.clientX-r.left)*d.w/r.width)),y:Math.max(0,Math.min(d.h,(e.clientY-r.top)*d.h/r.height))};}
  function rounded(c,x,y,w,h,radius){c.beginPath();if(typeof c.roundRect==="function"){c.roundRect(x,y,w,h,radius);}else{const r=Math.min(radius,w/2,h/2);c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);} }
  function drawOverlay(){
    syncOverlaySize(false);const d=dims();if(!d.w||!d.h)return;octx.clearRect(0,0,d.w,d.h);
    strokes.forEach(st=>{if(!st.points.length)return;octx.save();octx.globalCompositeOperation=st.erase?"destination-out":"source-over";octx.strokeStyle=st.color;octx.lineWidth=Math.max(1,st.size*d.w/1000);octx.lineCap="round";octx.lineJoin="round";octx.beginPath();octx.moveTo(st.points[0].x*d.w,st.points[0].y*d.h);st.points.slice(1).forEach(p=>octx.lineTo(p.x*d.w,p.y*d.h));if(st.points.length===1)octx.lineTo(st.points[0].x*d.w+.1,st.points[0].y*d.h+.1);octx.stroke();octx.restore();});
    captions.forEach(c=>{
      const size=Math.max(16,c.size*d.w/1000),lines=c.text.split("\n").slice(0,4),lineHeight=size*1.18;
      const y=c.position==="top"?Math.max(size,d.h*.13):c.position==="center"?d.h/2-(lines.length-1)*lineHeight/2:d.h-Math.max(size,d.h*.1)-(lines.length-1)*lineHeight;
      octx.save();octx.textAlign="center";octx.textBaseline="middle";octx.font="800 "+size+"px system-ui, sans-serif";octx.lineJoin="round";
      lines.forEach((line,i)=>{const yy=y+i*lineHeight;if(c.bg){const width=Math.min(d.w*.9,octx.measureText(line).width+size*.6),height=size*1.35;octx.fillStyle="rgba(15,18,28,.62)";rounded(octx,(d.w-width)/2,yy-height/2,width,height,height*.25);octx.fill();}octx.shadowColor="rgba(0,0,0,.7)";octx.shadowBlur=size*.2;octx.fillStyle=c.color;octx.fillText(line,d.w/2,yy,d.w*.9);});
      octx.restore();
    });
    if(vignette>0){octx.save();octx.globalCompositeOperation="multiply";const g=octx.createRadialGradient(d.w/2,d.h/2,Math.min(d.w,d.h)*.18,d.w/2,d.h/2,Math.max(d.w,d.h)*.72);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(9,12,22,"+(vignette/115)+")");octx.fillStyle=g;octx.fillRect(0,0,d.w,d.h);octx.restore();}
    if(grain>0){if(!noise){noise=document.createElement("canvas");noise.width=100;noise.height=100;const nctx=noise.getContext("2d"),im=nctx.createImageData(100,100);for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=Math.random()*180;}nctx.putImageData(im,0,0);}octx.save();octx.globalCompositeOperation="soft-light";octx.globalAlpha=grain/140;octx.fillStyle=octx.createPattern(noise,"repeat");octx.fillRect(0,0,d.w,d.h);octx.restore();}
    if(frame!=="none"){octx.save();const b=Math.max(8,Math.min(d.w,d.h)*(frame==="polaroid"?.045:.025));octx.fillStyle=qs("#studioFrameColor").value||"#fff";if(frame==="white"||frame==="black"){octx.lineWidth=b;octx.strokeStyle=frame==="black"?"#111":octx.fillStyle;octx.strokeRect(b/2,b/2,d.w-b,d.h-b);}else if(frame==="polaroid"){octx.fillStyle="#fff";octx.fillRect(0,0,d.w,b);octx.fillRect(0,d.h-b*2.8,d.w,b*2.8);octx.fillRect(0,0,b,d.h);octx.fillRect(d.w-b,0,b,d.h);}else if(frame==="film"){octx.fillStyle="#101010";octx.fillRect(0,0,d.w,b*1.7);octx.fillRect(0,d.h-b*1.7,d.w,b*1.7);octx.fillStyle="#fff";const hole=Math.max(3,b*.28),step=b*.85;for(let x=step;x<d.w-step;x+=step*2){octx.fillRect(x,b*.5,hole,hole);octx.fillRect(x,d.h-b*1.2,hole,hole);}}octx.restore();}
    syncOverlaySize(false);
  }
  function updateCropBox(){if(!cropRect){cropBox.style.display="none";return;}const r=photo.getBoundingClientRect(),sx=r.width/photo.width,sy=r.height/photo.height;cropBox.style.display="block";cropBox.style.left=(photo.offsetLeft+cropRect.x*sx)+"px";cropBox.style.top=(photo.offsetTop+cropRect.y*sy)+"px";cropBox.style.width=(cropRect.w*sx)+"px";cropBox.style.height=(cropRect.h*sy)+"px";}
  function setMode(next){mode=next;overlay.classList.toggle("active",next==="pen"||next==="eraser"||next==="crop");wrap.style.cursor=next==="crop"||next==="pen"||next==="eraser"?"crosshair":"default";qs("#studioHint").textContent=next==="crop"?"Drag a rectangle over the part of the photo you want to keep.":next==="pen"?"Drag on the photo to draw.":next==="eraser"?"Drag over your marks to erase them.":"Choose a tool or add a caption below.";}
  qs("#studioMode").addEventListener("change",e=>setMode(e.target.value));
  overlay.addEventListener("pointerdown",e=>{if(mode==="none")return;e.preventDefault();const p=point(e);overlay.setPointerCapture(e.pointerId);if(mode==="crop"){cropStart=p;cropRect={x:p.x,y:p.y,w:0,h:0};updateCropBox();return;}drawing=true;const st={color:brushColor,size:brush,erase:mode==="eraser",points:[{x:p.x/photo.width,y:p.y/photo.height}]};strokes.push(st);overlay._activeStroke=st;drawOverlay();});
  overlay.addEventListener("pointermove",e=>{if(mode==="crop"&&cropStart){const p=point(e);cropRect={x:Math.min(cropStart.x,p.x),y:Math.min(cropStart.y,p.y),w:Math.abs(p.x-cropStart.x),h:Math.abs(p.y-cropStart.y)};updateCropBox();return;}if(drawing&&overlay._activeStroke){const p=point(e);overlay._activeStroke.points.push({x:p.x/photo.width,y:p.y/photo.height});drawOverlay();}});
  function finish(){if(drawing){drawing=false;overlay._activeStroke=null;redoMarks=[];}if(mode==="crop"&&cropRect&&(cropRect.w<4||cropRect.h<4)){cropRect=null;updateCropBox();}cropStart=null;}
  overlay.addEventListener("pointerup",finish);overlay.addEventListener("pointercancel",finish);overlay.addEventListener("lostpointercapture",finish);
  qs("#studioBrush").addEventListener("input",e=>{brush=Number(e.target.value);qs("#studioBrushVal").textContent=brush+" px";});
  qs("#studioColor").addEventListener("input",e=>brushColor=e.target.value);
  qs("#studioUndo").addEventListener("click",()=>{if(strokes.length){redoMarks.push(strokes.pop());drawOverlay();}});qs("#studioRedo").addEventListener("click",()=>{if(redoMarks.length){strokes.push(redoMarks.pop());drawOverlay();}});
  qs("#studioClear").addEventListener("click",()=>{strokes=[];redoMarks=[];drawOverlay();tell("Drawings cleared.");});
  qs("#studioAddCaption").addEventListener("click",()=>{const value=qs("#studioCaption").value.trim();if(!value){tell("Write a caption or emoji first.");return;}captions.push({text:value,size:Number(qs("#studioFontSize").value),position:qs("#studioPosition").value,color:qs("#studioColor").value,bg:qs("#studioTextBg").checked});qs("#studioCaption").value="";drawOverlay();tell("Caption added to your photo.");});
  qs("#studioFontSize").addEventListener("input",e=>qs("#studioFontSizeVal").textContent=e.target.value+" px");
  qsa(".sticker").forEach(b=>b.addEventListener("click",()=>{captions.push({text:b.dataset.sticker,size:Number(qs("#studioFontSize").value),position:qs("#studioPosition").value,color:qs("#studioColor").value,bg:qs("#studioTextBg").checked});drawOverlay();tell("Sticker added.");}));
  qs("#studioClearCaptions").addEventListener("click",()=>{captions=[];drawOverlay();tell("Captions removed.");});
  qs("#studioVignette").addEventListener("input",e=>{vignette=Number(e.target.value);drawOverlay();});
  qs("#studioGrain").addEventListener("input",e=>{grain=Number(e.target.value);drawOverlay();});
  qs("#studioFrame").addEventListener("change",e=>{frame=e.target.value;drawOverlay();});
  qs("#studioFrameColor").addEventListener("input",drawOverlay);
  qs("#studioResetFx").addEventListener("click",()=>{vignette=0;grain=0;frame="none";qs("#studioVignette").value=0;qs("#studioGrain").value=0;qs("#studioFrame").value="none";drawOverlay();});
  qs("#studioApplyCrop").addEventListener("click",()=>{if(!photo.width||!cropRect||cropRect.w<4||cropRect.h<4){tell("Choose Freehand crop selection and drag over the photo first.");return;}const x=Math.round(cropRect.x),y=Math.round(cropRect.y),w=Math.max(1,Math.round(cropRect.w)),h=Math.max(1,Math.round(cropRect.h));const merged=document.createElement("canvas");merged.width=photo.width;merged.height=photo.height;const m=merged.getContext("2d"),retouch=qs("#retouchOverlay");if(photo.style.visibility!=="hidden"){m.globalAlpha=Number(photo.style.opacity||1);m.drawImage(photo,0,0);}if(retouch&&retouch.style.visibility!=="hidden"){m.globalAlpha=Number(retouch.style.opacity||1);m.drawImage(retouch,0,0);}if(overlay.style.visibility!=="hidden"){m.globalAlpha=Number(overlay.style.opacity||1);m.drawImage(overlay,0,0);}m.globalAlpha=1;const out=document.createElement("canvas");out.width=w;out.height=h;out.getContext("2d").drawImage(merged,x,y,w,h,0,0,w,h);out.toBlob(blob=>{if(!blob){tell("Could not apply crop.");return;}const f=new File([blob],"snaplab-crop.png",{type:"image/png"});const dt=new DataTransfer();dt.items.add(f);fileInput.files=dt.files;fileInput.dispatchEvent(new Event("change",{bubbles:true}));cropRect=null;updateCropBox();setMode("none");strokes=[];captions=[];vignette=grain=0;frame="none";qs("#studioVignette").value=0;qs("#studioGrain").value=0;qs("#studioFrame").value="none";},"image/png");});
  function buildCompositeCanvas(){
    if(!photo.width||!photo.height)return null;
    syncOverlaySize(false);
    const maxVal=qs("#studioExportSize").value;
    const max=maxVal==="original"?Math.max(photo.width,photo.height):Number(maxVal);
    const scale=Math.min(1,max/Math.max(photo.width,photo.height));
    const merged=document.createElement("canvas");
    merged.width=Math.max(1,Math.round(photo.width*scale));
    merged.height=Math.max(1,Math.round(photo.height*scale));
    const m=merged.getContext("2d"),retouch=qs("#retouchOverlay");
    if(photo.style.visibility!=="hidden"){
      m.globalAlpha=Number(photo.style.opacity||1);
      m.drawImage(photo,0,0,merged.width,merged.height);
    }
    if(retouch&&retouch.style.visibility!=="hidden"){
      m.globalAlpha=Number(retouch.style.opacity||1);
      m.drawImage(retouch,0,0,merged.width,merged.height);
    }
    if(overlay.style.visibility!=="hidden"){
      m.globalAlpha=Number(overlay.style.opacity||1);
      m.drawImage(overlay,0,0,merged.width,merged.height);
    }
    m.globalAlpha=1;
    return merged;
  }
  function exportComposite(){
    const merged=buildCompositeCanvas();
    if(!merged){tell("Choose a photo first.");return;}
    const type=qs("#exportFormat").value;
    const mime=type==="image/jpeg"?"image/jpeg":type==="image/webp"?"image/webp":"image/png";
    const quality=Number(qs("#studioQuality").value)/100;
    merged.toBlob(blob=>{
      if(!blob){tell("Export failed. Try PNG or a smaller image size.");return;}
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      const base=(qs("#fileInfo").textContent||"snaplab-photo").replace(/\\.[^/.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-");
      a.href=url;
      a.download=base+"-snaplab."+(mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":"png");
      document.body.appendChild(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      tell("Exported "+merged.width+" × "+merged.height+" image.");
    },mime,mime==="image/png"?undefined:quality);
  }
  async function copyComposite(){
    const button=qs("#copyImageBtn");
    if(!photo.width||!photo.height){tell("Choose a photo first.");return;}
    if(!navigator.clipboard||typeof navigator.clipboard.write!=="function"||typeof ClipboardItem==="undefined"){
      tell("Image clipboard is not supported here. Use Download edited photo instead.");
      return;
    }
    const merged=buildCompositeCanvas();
    if(!merged){tell("Choose a photo first.");return;}
    button.disabled=true;
    try{
      const pngPromise=new Promise((resolve,reject)=>{
        merged.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare the PNG for clipboard.")),"image/png");
      });
      await navigator.clipboard.write([new ClipboardItem({"image/png":pngPromise})]);
      tell("Copied image to clipboard. Paste it wherever you need.");
    }catch(error){
      console.warn("SnapLab clipboard:",error);
      tell("Could not copy the image. Check clipboard permission or use Download instead.");
    }finally{
      button.disabled=false;
    }
  }
  qs("#studioQuality").value)/100;merged.toBlob(blob=>{if(!blob){tell("Export failed. Try PNG or a smaller image size.");return;}const url=URL.createObjectURL(blob),a=document.createElement("a"),base=(qs("#fileInfo").textContent||"snaplab-photo").replace(/\.[^/.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-");a.href=url;a.download=base+"-snaplab."+(mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":"png");document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);tell("Exported "+merged.width+" × "+merged.height+" image.");},mime,mime==="image/png"?undefined:quality);}
  qs("#studioQuality").addEventListener("input",e=>qs("#studioQualityVal").textContent=e.target.value+"%");
  document.addEventListener("click",e=>{
    const copy=e.target.closest("#copyImageBtn");
    if(copy){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();copyComposite();return;}
    const b=e.target.closest("#downloadBtn,#topExportBtn");
    if(!b)return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();exportComposite();
  },true);
  const extraLooks={rose:[105,103,118,22,2,12,4],forest:[100,118,128,-12,0,8,18],matte:[108,87,83,8,0,24,8],dramatic:[94,145,115,-5,0,0,42],pastel:[114,82,91,14,0,18,0],noir:[96,138,0,0,0,0,35]};
  Object.keys(extraLooks).forEach(name=>{const make=()=>{const v=extraLooks[name];[["brightness",v[0]],["contrast",v[1]],["saturation",v[2]],["warmth",v[3]],["blur",v[4]]].forEach(([id,value])=>{const el=qs("#"+id);if(el){el.value=value;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));}});vignette=v[6];qs("#studioVignette").value=v[6];grain=v[5];qs("#studioGrain").value=v[5];drawOverlay();tell(name.charAt(0).toUpperCase()+name.slice(1)+" look applied.");};qsa("[data-preset='"+name+"']").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();make();}));});
  const mo=new MutationObserver(()=>{if(photo.width&&photo.height){syncOverlaySize(true);drawOverlay();}});mo.observe(photo,{attributes:true,attributeFilter:["width","height"]});
  const ro=new ResizeObserver(()=>syncOverlaySize(false));ro.observe(photo);
  function clearStudioState(){strokes=[];redoMarks=[];captions=[];vignette=0;grain=0;frame="none";cropRect=null;qs("#studioVignette").value=0;qs("#studioGrain").value=0;qs("#studioFrame").value="none";if(photo.width&&photo.height){syncOverlaySize(false);drawOverlay();}else{octx.clearRect(0,0,overlay.width,overlay.height);}}
  fileInput.addEventListener("change",()=>{clearStudioState();setTimeout(()=>{syncOverlaySize(false);drawOverlay();},180);});
  qs("#stage").addEventListener("drop",clearStudioState,true);
  ["#resetBtn","#resetPanel"].forEach(sel=>qs(sel).addEventListener("click",()=>{clearStudioState();setMode("none");}));
  window.addEventListener("resize",()=>syncOverlaySize(false));
  qs("#studioQualityVal").textContent="90%";setMode("none");qsa(".tool-tab").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.tab==="studio"){qs("#panelTitle").textContent="Studio tools";qs("#panelIntro").textContent="Brush, captions, stickers, frames and export enhancements — all without an API key.";}else{setMode("none");cropRect=null;updateCropBox();}}));
})();
