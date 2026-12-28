(function(){
  "use strict";
  const $ = function(s){return document.querySelector(s);};
  const $$ = function(s){return Array.from(document.querySelectorAll(s));};
  const canvas=$("#photoCanvas"), ctx=canvas.getContext("2d",{willReadFrequently:true});
  const stage=$("#stage"), fileInput=$("#fileInput"), emptyState=$("#emptyState"), canvasWrap=$("#canvasWrap");
  const beforeCanvas=document.createElement("canvas");
  beforeCanvas.id="beforeCanvas";beforeCanvas.hidden=true;beforeCanvas.setAttribute("aria-label","Original photo preview");
  canvas.parentNode.insertBefore(beforeCanvas,canvas);
  const beforeCtx=beforeCanvas.getContext("2d");
  let compareMode=false;
  let sourceImage=null, fileName="", toastTimer=null, history=[], historyIndex=-1;
  const defaults={brightness:100,contrast:100,saturation:100,warmth:0,blur:0,rotation:0,flipX:1,flipY:1,preset:"original",text:"",textSize:54,textColor:"#ffffff",textShadow:true,cropRatio:"free"};
  const identityCurve=()=>[0,64,128,192,255];
  function defaultAdvanced(){return {hsl:{channel:"orange",hue:0,saturation:0,lightness:0},curves:{master:identityCurve(),red:identityCurve(),green:identityCurve(),blue:identityCurve()}};}
  function freshState(){return Object.assign({},defaults,{advanced:defaultAdvanced()});}
  let state=freshState();
  const presetStates={
    original:{brightness:100,contrast:100,saturation:100,warmth:0,blur:0},
    vivid:{brightness:103,contrast:112,saturation:145,warmth:5,blur:0},
    soft:{brightness:106,contrast:91,saturation:112,warmth:8,blur:0},
    cinema:{brightness:96,contrast:122,saturation:86,warmth:-4,blur:0},
    warm:{brightness:105,contrast:106,saturation:118,warmth:42,blur:0},
    mono:{brightness:103,contrast:112,saturation:0,warmth:0,blur:0},
    vintage:{brightness:108,contrast:88,saturation:75,warmth:28,blur:0},
    cool:{brightness:101,contrast:105,saturation:105,warmth:-35,blur:0}
  };
  function toast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove("show");},2300);}
  function hasImage(){if(!sourceImage){toast("Choose a photo to start editing.");return false;}return true;}
  function cloneState(){return JSON.parse(JSON.stringify(state));}
  function saveHistory(){const snap=JSON.stringify(state);if(history[historyIndex]===snap)return;history=history.slice(0,historyIndex+1);history.push(snap);if(history.length>40)history.shift();historyIndex=history.length-1;updateHistoryButtons();}
  function updateHistoryButtons(){$("#undoBtn").disabled=historyIndex<=0;$("#redoBtn").disabled=historyIndex<0||historyIndex>=history.length-1;}
  function restoreSnapshot(index){if(index<0||index>=history.length)return;historyIndex=index;state=JSON.parse(history[index]);syncControls();render();updateHistoryButtons();}
  function refreshBeforeCanvas(){if(!sourceImage)return;const w=sourceImage.naturalWidth||sourceImage.width,h=sourceImage.naturalHeight||sourceImage.height;beforeCanvas.width=w;beforeCanvas.height=h;beforeCtx.clearRect(0,0,w,h);beforeCtx.drawImage(sourceImage,0,0,w,h);}
  function setCompareMode(active){if(active&&!sourceImage){toast("Choose a photo before comparing.");return;}compareMode=!!active;beforeCanvas.hidden=!compareMode;canvas.hidden=compareMode;const overlay=$("#studioOverlay");if(overlay)overlay.hidden=compareMode;const retouch=$("#retouchOverlay");if(retouch)retouch.hidden=compareMode;const button=$("#compareBtn");if(button){button.disabled=!sourceImage;button.setAttribute("aria-pressed",String(compareMode));button.textContent=compareMode?"↩ Back to edit":"◐ Compare";button.title=compareMode?"Return to your edited photo":"Compare the original photo with your edit";}}
  function setImage(img,name){sourceImage=img;fileName=name||"photo";state=freshState();refreshBeforeCanvas();setCompareMode(false);history=[];historyIndex=-1;saveHistory();emptyState.classList.add("hidden");canvasWrap.classList.add("visible");$("#stageFooter").classList.remove("hidden");$("#fileInfo").textContent=fileName;$("#imageMeta").textContent=Math.round(img.naturalWidth||img.width)+" × "+Math.round(img.naturalHeight||img.height)+" px";syncControls();render();toast("Photo ready — happy editing!");}
  function loadFile(file){if(!file)return;if(!file.type||file.type.indexOf("image/")!==0){toast("Please choose an image file.");return;}if(file.size>35*1024*1024){toast("This image is larger than 35 MB.");return;}const url=URL.createObjectURL(file);const img=new Image();img.onload=function(){URL.revokeObjectURL(url);setImage(img,file.name);};img.onerror=function(){URL.revokeObjectURL(url);toast("This image could not be opened.");};img.src=url;}
  let advancedWarningShown=false;
  const CURVE_X=[0,64,128,192,255];
  function curveIsIdentity(points){return !Array.isArray(points)||points.length!==5||points.every((v,i)=>Number(v)===CURVE_X[i]);}
  function makeCurveLut(points){
    const values=Array.isArray(points)&&points.length===5?points.map(v=>Math.max(0,Math.min(255,Number(v)||0))):CURVE_X;
    const lut=new Uint8ClampedArray(256);
    for(let x=0;x<256;x++){
      let segment=0;while(segment<3&&x>CURVE_X[segment+1])segment++;
      const ratio=(x-CURVE_X[segment])/(CURVE_X[segment+1]-CURVE_X[segment]);
      lut[x]=values[segment]+(values[segment+1]-values[segment])*ratio;
    }
    return lut;
  }
  function rgbToHsl(r,g,b){
    r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
    let h=0,s=0;const l=(max+min)/2;
    if(delta!==0){
      s=delta/(1-Math.abs(2*l-1));
      if(max===r)h=60*(((g-b)/delta)%6);
      else if(max===g)h=60*((b-r)/delta+2);
      else h=60*((r-g)/delta+4);
    }
    return [(h+360)%360,s,l];
  }
  function hslToRgb(h,s,l){
    h=((h%360)+360)%360;s=Math.max(0,Math.min(1,s));l=Math.max(0,Math.min(1,l));
    const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
    let rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
    return rgb.map(v=>Math.round((v+m)*255));
  }
  function hueWeight(hue,center){
    const distance=Math.abs(((hue-center+540)%360)-180);
    const t=Math.max(0,Math.min(1,1-distance/34));
    return t*t*(3-2*t);
  }
  function applyAdvancedAdjustments(target,w,h,advanced){
    const cfg=advanced||defaultAdvanced(),hsl=cfg.hsl||{},curves=cfg.curves||{};
    const centers={red:0,orange:30,yellow:60,green:120,aqua:180,blue:240,purple:275,magenta:320};
    const center=centers[hsl.channel]??30;
    const hueShift=Number(hsl.hue)||0,satShift=Number(hsl.saturation)||0,lightShift=Number(hsl.lightness)||0;
    const useHsl=!!(hueShift||satShift||lightShift),useMaster=!curveIsIdentity(curves.master);
    const useRed=!curveIsIdentity(curves.red),useGreen=!curveIsIdentity(curves.green),useBlue=!curveIsIdentity(curves.blue);
    if(!useHsl&&!useMaster&&!useRed&&!useGreen&&!useBlue)return;
    if(w*h>16000000){
      if(!advancedWarningShown){toast("Advanced color tools are paused above 16 megapixels to protect device memory.");advancedWarningShown=true;}
      return;
    }
    let image;
    try{image=target.getImageData(0,0,w,h);}
    catch(error){toast("Advanced color processing is unavailable for this image in this browser.");return;}
    const data=image.data,master=useMaster?makeCurveLut(curves.master):null;
    const red=useRed?makeCurveLut(curves.red):null,green=useGreen?makeCurveLut(curves.green):null,blue=useBlue?makeCurveLut(curves.blue):null;
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]===0)continue;
      let r=data[i],g=data[i+1],b=data[i+2];
      if(master){r=master[r];g=master[g];b=master[b];}
      if(red)r=red[r];if(green)g=green[g];if(blue)b=blue[b];
      if(useHsl){
        let [hue,saturation,lightness]=rgbToHsl(r,g,b);
        const weight=saturation<.025?0:hueWeight(hue,center);
        if(weight){
          hue=(hue+hueShift*weight+360)%360;
          saturation=Math.max(0,Math.min(1,saturation+(satShift/100)*weight));
          lightness=Math.max(0,Math.min(1,lightness+(lightShift/100)*.5*weight));
          [r,g,b]=hslToRgb(hue,saturation,lightness);
        }
      }
      data[i]=r;data[i+1]=g;data[i+2]=b;
    }
    target.putImageData(image,0,0);
  }
  function render(){
    if(!sourceImage)return;
    const iw=sourceImage.naturalWidth||sourceImage.width, ih=sourceImage.naturalHeight||sourceImage.height;
    const angle=((state.rotation%360)+360)%360, sideways=angle===90||angle===270;
    const w=sideways?ih:iw,h=sideways?iw:ih;
    canvas.width=w;canvas.height=h;
    ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle*Math.PI/180);ctx.scale(state.flipX,state.flipY);
    ctx.filter="brightness("+state.brightness+"%) contrast("+state.contrast+"%) saturate("+state.saturation+"%) blur("+state.blur+"px)";
    ctx.drawImage(sourceImage,-iw/2,-ih/2,iw,ih);ctx.restore();ctx.filter="none";
    if(state.warmth!==0){ctx.save();ctx.globalCompositeOperation="soft-light";const alpha=Math.min(.42,Math.abs(state.warmth)/250);ctx.fillStyle=state.warmth>0?"rgba(255,150,55,"+alpha+")":"rgba(55,125,255,"+alpha+")";ctx.fillRect(0,0,w,h);ctx.restore();}
    if(state.preset==="vintage"||state.preset==="cinema"){ctx.save();ctx.globalCompositeOperation="multiply";const grd=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.2,w/2,h/2,Math.max(w,h)*.72);grd.addColorStop(0,"rgba(0,0,0,0)");grd.addColorStop(1,state.preset==="vintage"?"rgba(78,43,18,.18)":"rgba(10,16,35,.2)");ctx.fillStyle=grd;ctx.fillRect(0,0,w,h);ctx.restore();}
    applyAdvancedAdjustments(ctx,w,h,state.advanced);
    if(state.text.trim()){
      const size=Math.max(16,Math.round(state.textSize*(w/1000)));ctx.save();ctx.textAlign="center";ctx.textBaseline="bottom";ctx.font="800 "+size+"px Inter, ui-sans-serif, system-ui, sans-serif";ctx.lineJoin="round";
      const lines=state.text.split("\n").slice(0,3), lineHeight=size*1.18, y=h-Math.max(26,h*.075)-(lines.length-1)*lineHeight;
      lines.forEach(function(line,i){if(state.textShadow){ctx.shadowColor="rgba(0,0,0,.68)";ctx.shadowBlur=size*.22;ctx.shadowOffsetY=size*.07;ctx.strokeStyle="rgba(0,0,0,.4)";ctx.lineWidth=Math.max(2,size*.08);ctx.strokeText(line,w/2,y+i*lineHeight,w*.88);}ctx.fillStyle=state.textColor;ctx.fillText(line,w/2,y+i*lineHeight,w*.88);});
      ctx.restore();
    }
    $("#imageMeta").textContent=w+" × "+h+" px";
    canvas.style.width="auto";canvas.style.height="auto";applyZoom();
  }
  function applyZoom(){const z=Number($("#zoom").value)||85;$("#zoomValue").textContent=z+"%";if(sourceImage){const maxW=Math.max(240,stage.clientWidth-90);const naturalW=canvas.width;const base=Math.min(1,maxW/naturalW);canvas.style.width=Math.round(naturalW*base*z/85)+"px";canvas.style.height="auto";beforeCanvas.style.width=canvas.style.width;beforeCanvas.style.height="auto";}}
  function syncControls(){
    ["brightness","contrast","saturation","warmth","blur"].forEach(function(key){$("#"+key).value=state[key];});
    $("#brightnessVal").textContent=state.brightness+"%";$("#contrastVal").textContent=state.contrast+"%";$("#saturationVal").textContent=state.saturation+"%";$("#warmthVal").textContent=state.warmth>0?"+"+state.warmth:state.warmth;$("#blurVal").textContent=state.blur+" px";
    $("#overlayText").value=state.text;$("#textCount").textContent=state.text.length+" / 80";$("#textSize").value=state.textSize;$("#textSizeVal").textContent=state.textSize+" px";$("#textColor").value=state.textColor;$("#textShadow").checked=state.textShadow;
    $$(".preset").forEach(function(b){b.classList.toggle("active",b.dataset.preset===state.preset);});
    $$(".crop-choice[data-preset]").forEach(function(b){b.classList.toggle("active",b.dataset.preset===state.preset);});
    $$(".crop-choice[data-ratio]").forEach(function(b){b.classList.toggle("active",b.dataset.ratio===state.cropRatio);});
    if(window.SnapLabPhase2)window.SnapLabPhase2.syncFromEditor();
  }
  function applyPreset(name){if(!presetStates[name])return;Object.assign(state,presetStates[name]);state.preset=name;syncControls();render();saveHistory();}
  function openFile(){fileInput.click();}
  $("#browseBtn").addEventListener("click",openFile);$("#topExportBtn").addEventListener("click",function(){if(hasImage())downloadImage();});
  fileInput.addEventListener("change",function(e){loadFile(e.target.files&&e.target.files[0]);fileInput.value="";});
  ["dragenter","dragover"].forEach(function(evt){stage.addEventListener(evt,function(e){e.preventDefault();stage.classList.add("dragging");});});
  ["dragleave","drop"].forEach(function(evt){stage.addEventListener(evt,function(e){e.preventDefault();stage.classList.remove("dragging");});});
  stage.addEventListener("drop",function(e){const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];loadFile(f);});
  canvasWrap.addEventListener("click",function(){});
  $$(".tool-tab").forEach(function(btn){btn.addEventListener("click",function(){if(!hasImage())return;$$(".tool-tab").forEach(function(b){b.classList.toggle("active",b===btn);});$$(".control-panel").forEach(function(p){p.classList.toggle("active",p.dataset.panel===btn.dataset.tab);});const names={adjust:"Adjustments",filters:"Filters & looks",crop:"Crop & transform",text:"Text & stickers",studio:"Studio tools",advanced:"Advanced editing",ai:"AI Studio"};const intros={adjust:"Fine-tune light, color and detail to get the look just right.",filters:"Give your photo a different mood with one tap.",crop:"Change the frame, rotate or flip your image.",text:"Add a caption, a name or a little personality.",studio:"Brush, captions, stickers, frames and export enhancements.",advanced:"HSL mixer, tone curves, layer controls and retouch tools.",ai:"Optional on-device AI for background removal, object removal and image upscaling."};$("#panelTitle").textContent=names[btn.dataset.tab];$("#panelIntro").textContent=intros[btn.dataset.tab];});});
  ["brightness","contrast","saturation","warmth","blur"].forEach(function(key){const el=$("#"+key);el.addEventListener("input",function(){state[key]=Number(el.value);state.preset="custom";$("#"+key+"Val").textContent=key==="warmth"?(state[key]>0?"+"+state[key]:state[key]):key==="blur"?state[key]+" px":state[key]+"%";$$(".preset").forEach(function(b){b.classList.remove("active");});render();});el.addEventListener("change",saveHistory);});
  $$(".preset").forEach(function(btn){btn.addEventListener("click",function(){if(!hasImage())return;applyPreset(btn.dataset.preset);});});
  $$(".crop-choice[data-preset]").forEach(function(btn){btn.addEventListener("click",function(){if(!hasImage())return;applyPreset(btn.dataset.preset);});});
  $$(".crop-choice[data-ratio]").forEach(function(btn){btn.addEventListener("click",function(){state.cropRatio=btn.dataset.ratio;syncControls();});});
  $("#rotateLeft").addEventListener("click",function(){if(!hasImage())return;state.rotation=(state.rotation+270)%360;render();saveHistory();});
  $("#rotateRight").addEventListener("click",function(){if(!hasImage())return;state.rotation=(state.rotation+90)%360;render();saveHistory();});
  $("#flipH").addEventListener("click",function(){if(!hasImage())return;state.flipX*=-1;render();saveHistory();});
  $("#flipV").addEventListener("click",function(){if(!hasImage())return;state.flipY*=-1;render();saveHistory();});
  $("#applyCrop").addEventListener("click",function(){
    if(!hasImage())return;const ratio=state.cropRatio;if(ratio==="free"){toast("Choose an aspect ratio first.");return;}
    const w=canvas.width,h=canvas.height,target=Number(ratio);let cw=w,ch=h;
    if(w/h>target)cw=Math.round(h*target);else ch=Math.round(w/target);
    const sx=Math.round((w-cw)/2),sy=Math.round((h-ch)/2),c=document.createElement("canvas");c.width=cw;c.height=ch;c.getContext("2d").drawImage(canvas,sx,sy,cw,ch,0,0,cw,ch);
    const cropped=new Image();cropped.onload=function(){sourceImage=cropped;refreshBeforeCanvas();setCompareMode(false);state=freshState();history=[];historyIndex=-1;saveHistory();syncControls();render();toast("Crop applied.");};cropped.src=c.toDataURL("image/png");
  });
  $("#overlayText").addEventListener("input",function(){state.text=this.value;$("#textCount").textContent=this.value.length+" / 80";render();});$("#overlayText").addEventListener("change",saveHistory);
  $("#textSize").addEventListener("input",function(){state.textSize=Number(this.value);$("#textSizeVal").textContent=state.textSize+" px";render();});$("#textSize").addEventListener("change",saveHistory);
  $("#textColor").addEventListener("input",function(){state.textColor=this.value;render();});$("#textColor").addEventListener("change",saveHistory);
  $("#textShadow").addEventListener("change",function(){state.textShadow=this.checked;render();saveHistory();});
  $("#clearText").addEventListener("click",function(){state.text="";syncControls();render();saveHistory();});
  $("#zoom").addEventListener("input",applyZoom);window.addEventListener("resize",applyZoom);
  function resetAll(){if(!hasImage())return;state=freshState();syncControls();render();saveHistory();toast("Edits reset.");}
  $("#resetBtn").addEventListener("click",resetAll);$("#resetPanel").addEventListener("click",resetAll);
  $("#undoBtn").addEventListener("click",function(){restoreSnapshot(historyIndex-1);});$("#redoBtn").addEventListener("click",function(){restoreSnapshot(historyIndex+1);});
  function downloadImage(){if(!hasImage())return;const type=$("#exportFormat").value;const out=document.createElement("canvas");out.width=canvas.width;out.height=canvas.height;out.getContext("2d").drawImage(canvas,0,0);const mime=type==="image/jpeg"?"image/jpeg":"image/png";const url=out.toDataURL(mime,mime==="image/jpeg"?.92:undefined);const a=document.createElement("a");const base=(fileName||"snaplab-photo").replace(/\.[^/.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-");a.href=url;a.download=base+"-edited."+(mime==="image/jpeg"?"jpg":"png");document.body.appendChild(a);a.click();a.remove();toast("Your edited photo has been downloaded.");}
  $("#downloadBtn").addEventListener("click",downloadImage);
  document.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();restoreSnapshot(historyIndex-1);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){e.preventDefault();restoreSnapshot(historyIndex+1);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="o"){e.preventDefault();openFile();}});
  window.SnapLabEditor={
    hasImage:function(){return !!sourceImage;},
    getAdvancedAdjustments:function(){return JSON.parse(JSON.stringify(state.advanced||defaultAdvanced()));},
    setAdvancedAdjustments:function(values,commit){
      state.advanced=JSON.parse(JSON.stringify(values||defaultAdvanced()));
      state.preset="custom";render();if(commit)saveHistory();
    },
    toggleCompare:function(){setCompareMode(!compareMode);},
    setCompare:function(active){setCompareMode(active);},
    getPresetValues:function(){return {brightness:state.brightness,contrast:state.contrast,saturation:state.saturation,warmth:state.warmth,blur:state.blur};},
    applyCustomPreset:function(values,label){
      if(!hasImage())return false;
      const limits={brightness:[0,200],contrast:[0,200],saturation:[0,200],warmth:[-100,100],blur:[0,12]};
      Object.keys(limits).forEach(function(key){const value=Number(values&&values[key]);if(Number.isFinite(value)){state[key]=Math.min(limits[key][1],Math.max(limits[key][0],value));}});
      state.preset="custom";syncControls();render();saveHistory();toast((label||"Custom")+" preset applied.");return true;
    }
  };
  const compareButton=$("#compareBtn");if(compareButton)compareButton.addEventListener("click",function(){setCompareMode(!compareMode);});
  syncControls();updateHistoryButtons();
})();
