(function(){
  "use strict";
  const $=selector=>document.querySelector(selector);
  const photo=$("#photoCanvas"),studio=$("#studioOverlay"),wrap=$("#canvasWrap"),fileInput=$("#fileInput");
  if(!photo||!studio||!wrap||!window.SnapLabEditor)return;
  const retouch=document.createElement("canvas");
  retouch.id="retouchOverlay";retouch.className="retouch-overlay";retouch.setAttribute("aria-label","Retouch layer");
  wrap.insertBefore(retouch,studio);
  const rctx=retouch.getContext("2d");
  let retouchReady=false;
  const $toast=$("#toast");
  function toast(message){if(!$toast)return;$toast.textContent=message;$toast.classList.add("show");clearTimeout($toast._phase2Timer);$toast._phase2Timer=setTimeout(()=>$toast.classList.remove("show"),2600);}
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  let advanced=window.SnapLabEditor.getAdvancedAdjustments();
  const centers={red:0,orange:30,yellow:60,green:120,aqua:180,blue:240,purple:275,magenta:320};
  const curveX=[0,64,128,192,255],identity=()=>curveX.slice();
  const hslFields=["hue","saturation","lightness"];

  function updateCanvasSize(){
    if(!photo.width||!photo.height)return;
    if(retouchReady||mode!=="none"){
      if(retouch.width!==photo.width||retouch.height!==photo.height){
        retouch.width=photo.width;retouch.height=photo.height;retouchReady=true;
      }
    }
    retouch.style.left=photo.offsetLeft+"px";retouch.style.top=photo.offsetTop+"px";
    retouch.style.width=photo.getBoundingClientRect().width+"px";retouch.style.height=photo.getBoundingClientRect().height+"px";
  }
  function clearRetouch(){if(retouchReady)rctx.clearRect(0,0,retouch.width,retouch.height);}
  function releaseRetouch(){setMode("none");$("#retouchMode").value="none";clearRetouch();retouch.width=1;retouch.height=1;retouchReady=false;updateCanvasSize();}

  // HSL mixer controls
  function syncHslControls(){
    const h=advanced.hsl||{channel:"orange",hue:0,saturation:0,lightness:0};
    $("#hslChannel").value=h.channel||"orange";
    $("#hslHue").value=Number(h.hue)||0;$("#hslHueVal").textContent=(Number(h.hue)>0?"+":"")+(Number(h.hue)||0)+"°";
    $("#hslSaturation").value=Number(h.saturation)||0;$("#hslSaturationVal").textContent=(Number(h.saturation)>0?"+":"")+(Number(h.saturation)||0);
    $("#hslLightness").value=Number(h.lightness)||0;$("#hslLightnessVal").textContent=(Number(h.lightness)>0?"+":"")+(Number(h.lightness)||0);
  }
  function applyAdvanced(commit){
    window.SnapLabEditor.setAdvancedAdjustments(advanced,!!commit);
  }
  $("#hslChannel").addEventListener("change",e=>{advanced.hsl.channel=e.target.value;applyAdvanced(true);});
  hslFields.forEach(field=>{
    const id="#hsl"+field.charAt(0).toUpperCase()+field.slice(1);
    $(id).addEventListener("input",e=>{
      advanced.hsl[field]=Number(e.target.value);
      const out=$(id+"Val");out.textContent=(Number(e.target.value)>0?"+":"")+e.target.value+(field==="hue"?"°":"");
      applyAdvanced(false);
    });
    $(id).addEventListener("change",()=>applyAdvanced(true));
  });
  $("#resetHsl").addEventListener("click",()=>{
    advanced.hsl={channel:advanced.hsl.channel||"orange",hue:0,saturation:0,lightness:0};
    syncHslControls();applyAdvanced(true);
  });

  // Editable five-point RGB tone curves; endpoints stay fixed.
  const graph=$("#curveGraph"),gctx=graph.getContext("2d");
  let activePoint=-1;
  const currentCurve=()=>advanced.curves[$("#curveChannel").value]||identity();
  function graphPoint(index,value){
    const pad=25,w=graph.width-pad*2,h=graph.height-pad*2;
    return{x:pad+curveX[index]/255*w,y:graph.height-pad-value/255*h};
  }
  function drawCurve(){
    const w=graph.width,h=graph.height,pad=25,points=currentCurve();
    gctx.clearRect(0,0,w,h);gctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--panel").trim()||"#fff";gctx.fillRect(0,0,w,h);
    gctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--line").trim()||"#ddd";gctx.lineWidth=1;
    for(let i=0;i<=4;i++){
      const x=pad+(w-pad*2)*i/4,y=pad+(h-pad*2)*i/4;
      gctx.beginPath();gctx.moveTo(x,pad);gctx.lineTo(x,h-pad);gctx.stroke();
      gctx.beginPath();gctx.moveTo(pad,y);gctx.lineTo(w-pad,y);gctx.stroke();
    }
    gctx.setLineDash([4,4]);gctx.strokeStyle="#9aa4b4";gctx.beginPath();gctx.moveTo(pad,h-pad);gctx.lineTo(w-pad,pad);gctx.stroke();gctx.setLineDash([]);
    gctx.strokeStyle=$("#curveChannel").value==="master"?"#8b73f5":$("#curveChannel").value;gctx.lineWidth=2.5;gctx.beginPath();
    points.forEach((v,i)=>{const p=graphPoint(i,v);if(i===0)gctx.moveTo(p.x,p.y);else gctx.lineTo(p.x,p.y);});gctx.stroke();
    points.forEach((v,i)=>{const p=graphPoint(i,v);gctx.beginPath();gctx.arc(p.x,p.y,i===activePoint?7:5,0,Math.PI*2);gctx.fillStyle="#fff";gctx.fill();gctx.strokeStyle="#7659ed";gctx.lineWidth=2;gctx.stroke();});
  }
  function pointerCurve(event,commit){
    const rect=graph.getBoundingClientRect(),x=(event.clientX-rect.left)*graph.width/rect.width,y=(event.clientY-rect.top)*graph.height/rect.height,pad=25;
    if(activePoint<0)return;
    const normalized=clamp((graph.height-pad-y)/(graph.height-pad*2),0,1);
    currentCurve()[activePoint]=Math.round(normalized*255);
    drawCurve();applyAdvanced(!!commit);
  }
  graph.addEventListener("pointerdown",event=>{
    if(!window.SnapLabEditor.hasImage()){toast("Choose a photo before editing curves.");return;}
    const rect=graph.getBoundingClientRect(),x=(event.clientX-rect.left)*graph.width/rect.width,y=(event.clientY-rect.top)*graph.height/rect.height;
    let nearest=-1,best=Infinity;
    for(let i=1;i<=3;i++){const p=graphPoint(i,currentCurve()[i]),distance=Math.hypot(p.x-x,p.y-y);if(distance<best){best=distance;nearest=i;}}
    if(best>28)return;activePoint=nearest;graph.setPointerCapture(event.pointerId);pointerCurve(event,false);drawCurve();
  });
  graph.addEventListener("pointermove",event=>{if(activePoint>=0)pointerCurve(event,false);});
  function endCurve(){if(activePoint>=0){activePoint=-1;drawCurve();applyAdvanced(true);}}
  graph.addEventListener("pointerup",endCurve);graph.addEventListener("pointercancel",endCurve);graph.addEventListener("lostpointercapture",endCurve);
  $("#curveChannel").addEventListener("change",drawCurve);
  $("#resetCurve").addEventListener("click",()=>{advanced.curves[$("#curveChannel").value]=identity();drawCurve();applyAdvanced(true);});
  $("#resetAllCurves").addEventListener("click",()=>{["master","red","green","blue"].forEach(key=>advanced.curves[key]=identity());drawCurve();applyAdvanced(true);});

  // Built-in three-layer manager: base photo, clone-retouch canvas and Studio+ overlay.
  const layerDefs=[
    {id:"Photo",node:photo,visible:"#layerPhotoVisible",opacity:"#layerPhotoOpacity",output:"#layerPhotoOpacityVal"},
    {id:"Retouch",node:retouch,visible:"#layerRetouchVisible",opacity:"#layerRetouchOpacity",output:"#layerRetouchOpacityVal"},
    {id:"Studio",node:studio,visible:"#layerStudioVisible",opacity:"#layerStudioOpacity",output:"#layerStudioOpacityVal"}
  ];
  layerDefs.forEach(layer=>{
    const visibility=$(layer.visible),opacity=$(layer.opacity),output=$(layer.output);
    const update=()=>{
      layer.node.style.visibility=visibility.checked?"visible":"hidden";
      layer.node.style.opacity=String(Number(opacity.value)/100);
      output.textContent=opacity.value+"%";
    };
    visibility.addEventListener("change",update);opacity.addEventListener("input",update);update();
  });

  // Non-destructive clone-stamp / eraser layer.
  let mode="none",drawing=false,lastPoint=null,brush=32;
  function point(event){
    const rect=photo.getBoundingClientRect();
    return{x:clamp((event.clientX-rect.left)*photo.width/rect.width,0,photo.width),y:clamp((event.clientY-rect.top)*photo.height/rect.height,0,photo.height)};
  }
  function stamp(x,y){
    if(!photo.width||!photo.height)return;
    const size=Math.max(2,brush),radius=size/2;
    rctx.save();rctx.beginPath();rctx.arc(x,y,radius,0,Math.PI*2);rctx.clip();
    if(mode==="erase"){
      rctx.globalCompositeOperation="destination-out";rctx.fillStyle="#000";rctx.fillRect(x-radius,y-radius,size,size);
    }else{
      rctx.globalCompositeOperation="source-over";
      const sx=clamp(x-size*1.4,0,Math.max(0,photo.width-size)),sy=clamp(y-size*1.4,0,Math.max(0,photo.height-size));
      rctx.drawImage(photo,sx,sy,size,size,x-radius,y-radius,size,size);
    }
    rctx.restore();
  }
  function stampLine(a,b){
    const distance=Math.hypot(b.x-a.x,b.y-a.y),step=Math.max(2,brush*.22),count=Math.max(1,Math.ceil(distance/step));
    for(let i=1;i<=count;i++){const t=i/count;stamp(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);}
  }
  function setMode(value){
    mode=value;retouch.classList.toggle("active",mode!=="none");
    if(mode!=="none"){
      updateCanvasSize();
      $("#studioMode").value="none";$("#studioMode").dispatchEvent(new Event("change",{bubbles:true}));
      retouch.style.cursor=mode==="clone"?"copy":"cell";
      if(!$("#layerRetouchVisible").checked){$("#layerRetouchVisible").checked=true;$("#layerRetouchVisible").dispatchEvent(new Event("change"));}
      toast(mode==="clone"?"Clone Stamp active — brush near an area to copy from it.":"Retouch eraser active.");
    }else retouch.style.cursor="default";
  }
  $("#retouchMode").addEventListener("change",event=>setMode(event.target.value));
  $("#retouchBrush").addEventListener("input",event=>{brush=Number(event.target.value);$("#retouchBrushVal").textContent=brush+" px";});
  $("#clearRetouch").addEventListener("click",()=>{clearRetouch();toast("Retouch layer cleared.");});
  retouch.addEventListener("pointerdown",event=>{
    if(mode==="none"||!window.SnapLabEditor.hasImage())return;
    event.preventDefault();retouch.setPointerCapture(event.pointerId);drawing=true;lastPoint=point(event);stamp(lastPoint.x,lastPoint.y);
  });
  retouch.addEventListener("pointermove",event=>{
    if(!drawing||!lastPoint)return;event.preventDefault();const next=point(event);stampLine(lastPoint,next);lastPoint=next;
  });
  function finish(){drawing=false;lastPoint=null;}
  retouch.addEventListener("pointerup",finish);retouch.addEventListener("pointercancel",finish);retouch.addEventListener("lostpointercapture",finish);
  fileInput.addEventListener("change",()=>{releaseRetouch();$("#retouchMode").value="none";});
  $("#stage").addEventListener("drop",()=>{releaseRetouch();$("#retouchMode").value="none";},true);
  ["#resetBtn","#resetPanel"].forEach(selector=>$(selector).addEventListener("click",releaseRetouch));
  const resizeObserver=new ResizeObserver(updateCanvasSize);resizeObserver.observe(photo);
  const mutationObserver=new MutationObserver(updateCanvasSize);mutationObserver.observe(photo,{attributes:true,attributeFilter:["width","height"]});
  window.addEventListener("resize",updateCanvasSize);

  function syncFromEditor(){
    advanced=window.SnapLabEditor.getAdvancedAdjustments();
    syncHslControls();drawCurve();
  }
  window.SnapLabPhase2={syncFromEditor,resetRetouch:clearRetouch,setRetouchMode:setMode};
  syncFromEditor();updateCanvasSize();$("#retouchBrushVal").textContent=brush+" px";
})();