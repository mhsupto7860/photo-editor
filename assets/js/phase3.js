(function(){
  "use strict";
  const $=selector=>document.querySelector(selector);
  const photo=$("#photoCanvas"),wrap=$("#canvasWrap"),fileInput=$("#fileInput");
  if(!photo||!wrap)return;

  const MODEL_RUNTIME_VERSION="1.31.1";
  const ORT_CDN="https://cdn.jsdelivr.net/npm/onnxruntime-web@"+MODEL_RUNTIME_VERSION+"/dist/";
  const TRANSFORMERS_CDN="https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2";
  const MODEL_URLS={
    lama:"https://huggingface.co/g-ronimo/lama/resolve/7be723c92809c3b52f1bc11c1c403081b5243656/lama_512_int8.onnx",
    realesrFp16:"https://huggingface.co/skillsafe-ai/realesr-general-x4v3/resolve/042a40bc4c918349ad3e2e607a68ae509a4c27b5/model_fp16.onnx",
    realesrFp32:"https://huggingface.co/skillsafe-ai/realesr-general-x4v3/resolve/042a40bc4c918349ad3e2e607a68ae509a4c27b5/model.onnx"
  };
  const HASHES={
    lama:"cab19978adc306622fe37ef60d4a52103b99c98141d499c2a2366a7ed1255dbe",
    realesrFp16:"8dedfc4b8916f2426111561351bbd3c35d674214a3f5bc28190084cd15133a67",
    realesrFp32:"a946f7a9397021b9b6b7e71df3d2821b04cc09ff244423b7ca79cb191ce4a00e"
  };

  let transformersPromise=null,backgroundPipelinePromise=null,ortPromise=null;
  let lamaSessionPromise=null,realesrSessionPromise=null;
  let maskCanvas=null,maskContext=null,maskMode="none",maskDrawing=false,lastMaskPoint=null,brushSize=32;
  let currentResultBlob=null,currentResultUrl=null,currentResultName="snaplab-ai-result.png";
  let busy=false;
  const MAX_AI_SOURCE_PIXELS=6000000;
  const MAX_LAMA_SOURCE_PIXELS=4000000;

  function notify(message){const node=$("#aiStatus");if(node)node.textContent=message;}
  function progress(label,value,determinate){
    const box=$("#aiProgressWrap"),bar=$("#aiProgress"),text=$("#aiProgressLabel"),out=$("#aiProgressValue");
    if(!box||!bar||!text||!out)return;
    box.hidden=false;text.textContent=label;
    if(determinate){bar.removeAttribute("indeterminate");bar.value=Math.max(0,Math.min(100,value));out.textContent=Math.round(bar.value)+"%";}
    else{bar.removeAttribute("value");bar.setAttribute("indeterminate","");out.textContent="…";}
  }
  function finishProgress(){const box=$("#aiProgressWrap");if(box)box.hidden=true;}
  function currentPhoto(){
    if(!photo.width||!photo.height){notify("Choose a photo in the main editor first.");return null;}
    if(photo.hidden||$("#compareBtn")?.getAttribute("aria-pressed")==="true"){notify("Return to the edited preview before using AI tools.");return null;}
    if(photo.style.visibility==="hidden"){notify("Turn the Base photo layer back on in Advanced before using AI.");return null;}
    return photo;
  }
  function canvasBlob(canvas,type){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("The browser could not create the AI result file.")),type||"image/png");
    });
  }
  function displayResult(canvas,name,meta){
    if(currentResultUrl)URL.revokeObjectURL(currentResultUrl);
    currentResultBlob=null;
    $("#aiDownloadResult").disabled=true;
    $("#aiOpenResult").disabled=true;
    currentResultName=name||"snaplab-ai-result.png";
    canvasBlob(canvas,"image/png").then(blob=>{
      currentResultBlob=blob;currentResultUrl=URL.createObjectURL(blob);
      $("#aiResultPreview").src=currentResultUrl;
      $("#aiResultMeta").textContent=meta||canvas.width+" × "+canvas.height+" px";
      $("#aiResult").hidden=false;
      $("#aiDownloadResult").disabled=false;
      $("#aiOpenResult").disabled=false;
      notify("AI result is ready. Preview, download it, or open it in the editor.");
    }).catch(error=>notify(error.message));
  }
  function hasInput(){return !!currentPhoto();}
  function requirePixelLimit(source,limit,toolName){
    if(source.width*source.height>limit){
      throw new Error(toolName+" is limited to "+(limit/1000000)+" megapixels in this release to protect browser memory. Resize or crop the image first, then try again.");
    }
    return source;
  }
  function setBusy(value){
    busy=!!value;
    ["#aiRemoveBackground","#aiRemoveObject","#aiUpscale"].forEach(id=>{const b=$(id);if(b)b.disabled=busy;});
    ["#aiMaskBrush","#aiMaskEraser","#aiMaskStop","#aiClearMask"].forEach(id=>{const b=$(id);if(b)b.disabled=busy;});
  }
  async function withBusy(label,operation){
    if(busy)return;
    if(!hasInput())return;
    setBusy(true);progress(label,0,false);
    try{await operation();}
    catch(error){
      console.error("SnapLab AI:",error);
      notify(error&&error.message?error.message:"AI processing failed. Try a smaller image or another browser.");
    }finally{finishProgress();setBusy(false);}
  }

  async function loadTransformers(){
    if(!transformersPromise){
      transformersPromise=import(TRANSFORMERS_CDN).then(module=>{
        if(!module.pipeline)throw new Error("The Transformers.js runtime did not expose its pipeline API.");
        if(module.env){module.env.allowRemoteModels=true;module.env.allowLocalModels=false;}
        return module;
      }).catch(error=>{transformersPromise=null;throw new Error("Could not load the AI runtime. Check your internet connection and retry. "+error.message);});
    }
    return transformersPromise;
  }
  async function loadBackgroundPipeline(){
    if(!backgroundPipelinePromise){
      backgroundPipelinePromise=(async()=>{
        const library=await loadTransformers();
        return library.pipeline("background-removal","Xenova/modnet",{
          revision:"fa2fa546052fba4c08921230a26cc69a333fca12",
          dtype:"q8",
          progress_callback:info=>{
            if(info&&typeof info.progress==="number")progress("Downloading portrait model…",info.progress,true);
            else if(info&&info.status)progress("Preparing portrait model…",0,false);
          }
        });
      })().catch(error=>{backgroundPipelinePromise=null;throw error;});
    }
    return backgroundPipelinePromise;
  }

  async function loadOrt(){
    if(!ortPromise){
      ortPromise=import(ORT_CDN+"ort.all.bundle.min.mjs").then(ort=>{
        if(!ort.InferenceSession||!ort.Tensor)throw new Error("ONNX Runtime Web did not initialise.");
        if(ort.env&&ort.env.wasm){
          ort.env.wasm.wasmPaths=ORT_CDN;
          ort.env.wasm.numThreads=window.crossOriginIsolated?Math.max(1,Math.min(4,navigator.hardwareConcurrency||2)):1;
        }
        return ort;
      }).catch(error=>{ortPromise=null;throw new Error("Could not load ONNX Runtime Web. Check your internet connection and retry. "+error.message);});
    }
    return ortPromise;
  }
  async function fetchModel(url,options){
    const cfg=options||{},response=await fetch(url,{mode:"cors",cache:"force-cache"});
    if(!response.ok)throw new Error("Model download failed ("+response.status+"). Retry later.");
    const declared=Number(response.headers.get("content-length"))||0;
    if(cfg.maxBytes&&declared>cfg.maxBytes)throw new Error("The model file is larger than expected; it was not loaded.");
    const reader=response.body&&response.body.getReader?response.body.getReader():null;
    let bytes;
    if(reader){
      const chunks=[];let loaded=0;
      while(true){
        const part=await reader.read();if(part.done)break;
        chunks.push(part.value);loaded+=part.value.length;
        if(cfg.progress){const percent=declared?loaded/declared*100:0;progress(cfg.label||"Downloading model…",percent,!!declared);}
        if(cfg.maxBytes&&loaded>cfg.maxBytes){reader.cancel();throw new Error("Model download exceeded the allowed size and was stopped.");}
      }
      bytes=new Uint8Array(loaded);let offset=0;
      chunks.forEach(chunk=>{bytes.set(chunk,offset);offset+=chunk.length;});
    }else{
      bytes=new Uint8Array(await response.arrayBuffer());
    }
    if(cfg.minBytes&&bytes.length<cfg.minBytes)throw new Error("The model download was incomplete. Please retry.");
    if(cfg.maxBytes&&bytes.length>cfg.maxBytes)throw new Error("Model download exceeded the allowed size.");
    if(cfg.sha256){
      progress("Verifying model integrity…",0,false);
      const digest=await crypto.subtle.digest("SHA-256",bytes);
      const actual=Array.from(new Uint8Array(digest)).map(value=>value.toString(16).padStart(2,"0")).join("");
      if(actual!==cfg.sha256)throw new Error("Model integrity check failed. The file was rejected.");
    }
    return bytes.buffer;
  }

  // 1) Portrait background removal. The model returns a grayscale foreground matte.
  $("#aiRemoveBackground").addEventListener("click",()=>withBusy("Loading portrait background-removal model…",async()=>{
    const source=requirePixelLimit(currentPhoto(),MAX_AI_SOURCE_PIXELS,"Background removal");
    const pipeline=await loadBackgroundPipeline();
    progress("Analysing portrait locally…",0,false);
    const dataUrl=source.toDataURL("image/png");
    const output=await pipeline(dataUrl);
    if(!output||!output.length||typeof output[0].toCanvas!=="function")throw new Error("The segmentation model returned an unexpected mask format.");
    const mask=output[0].toCanvas();
    const result=document.createElement("canvas");result.width=source.width;result.height=source.height;
    const resultContext=result.getContext("2d",{willReadFrequently:true});
    resultContext.drawImage(source,0,0);
    const maskCanvasFull=document.createElement("canvas");maskCanvasFull.width=source.width;maskCanvasFull.height=source.height;
    const maskContextFull=maskCanvasFull.getContext("2d",{willReadFrequently:true});
    maskContextFull.drawImage(mask,0,0,source.width,source.height);
    const image=resultContext.getImageData(0,0,result.width,result.height);
    const maskPixels=maskContextFull.getImageData(0,0,result.width,result.height).data;
    for(let i=0;i<image.data.length;i+=4)image.data[i+3]=maskPixels[i];
    resultContext.putImageData(image,0,0);
    displayResult(result,"snaplab-background-removed.png","Transparent PNG · "+source.width+" × "+source.height+" px");
  }));

  // 2) LaMa object removal. The user paints a binary inpainting mask on a separate canvas.
  function ensureMaskCanvas(){
    if(maskCanvas)return;
    if(!photo.width||!photo.height)throw new Error("Choose a photo before creating an object-removal mask.");
    requirePixelLimit(photo,MAX_LAMA_SOURCE_PIXELS,"Object removal");
    maskCanvas=document.createElement("canvas");maskCanvas.className="ai-mask-overlay";maskCanvas.setAttribute("aria-label","Object removal selection mask");
    maskCanvas.width=photo.width;maskCanvas.height=photo.height;
    maskContext=maskCanvas.getContext("2d",{willReadFrequently:true});
    wrap.insertBefore(maskCanvas,wrap.querySelector("#studioOverlay"));
    syncMaskCanvas();
    maskCanvas.dataset.used="false";maskCanvas.dataset.wired="true";
    maskCanvas.addEventListener("pointerdown",event=>{
      if(maskMode==="none"||busy)return;
      event.preventDefault();maskCanvas.setPointerCapture(event.pointerId);maskDrawing=true;lastMaskPoint=maskPoint(event);drawMaskSegment(lastMaskPoint,lastMaskPoint);
    });
    maskCanvas.addEventListener("pointermove",event=>{
      if(!maskDrawing||!lastMaskPoint)return;event.preventDefault();const next=maskPoint(event);drawMaskSegment(lastMaskPoint,next);lastMaskPoint=next;
    });
    maskCanvas.addEventListener("pointerup",endMaskStroke);
    maskCanvas.addEventListener("pointercancel",endMaskStroke);
    maskCanvas.addEventListener("lostpointercapture",endMaskStroke);
  }
  function syncMaskCanvas(){
    if(!maskCanvas)return;
    if(photo.width&&photo.height&&(maskCanvas.width!==photo.width||maskCanvas.height!==photo.height)){
      maskCanvas.width=photo.width;maskCanvas.height=photo.height;maskContext=maskCanvas.getContext("2d",{willReadFrequently:true});
      maskMode="none";maskCanvas.dataset.used="false";setMaskMode("none");
    }
    maskCanvas.hidden=photo.hidden||$("#compareBtn")?.getAttribute("aria-pressed")==="true";
    maskCanvas.style.left=photo.offsetLeft+"px";maskCanvas.style.top=photo.offsetTop+"px";
    maskCanvas.style.width=photo.getBoundingClientRect().width+"px";maskCanvas.style.height=photo.getBoundingClientRect().height+"px";
  }
  function setMaskMode(value){
    maskMode=value;
    if(maskMode!=="none"){
      if(!currentPhoto())return;
      try{ensureMaskCanvas();}catch(error){notify(error.message);maskMode="none";return;}
    }
    if(maskCanvas){
      maskCanvas.classList.toggle("active",maskMode!=="none");
      maskCanvas.style.display=maskMode==="none"&&maskCanvas.dataset.used!=="true"?"none":"block";
    }
    [["#aiMaskBrush","brush"],["#aiMaskEraser","eraser"],["#aiMaskStop","none"]].forEach(([id,mode])=>$(id).setAttribute("aria-pressed",String(maskMode===mode)));
  }
  function maskPoint(event){
    const rect=photo.getBoundingClientRect();
    return{x:Math.max(0,Math.min(photo.width,(event.clientX-rect.left)*photo.width/rect.width)),y:Math.max(0,Math.min(photo.height,(event.clientY-rect.top)*photo.height/rect.height))};
  }
  function drawMaskSegment(a,b){
    const rect=photo.getBoundingClientRect(),scale=photo.width/Math.max(1,rect.width),size=brushSize*scale;
    maskContext.save();
    if(maskMode==="eraser"){maskContext.globalCompositeOperation="destination-out";maskContext.strokeStyle="#000";maskContext.fillStyle="#000";}
    else{maskContext.globalCompositeOperation="source-over";maskContext.strokeStyle="rgba(255,70,90,.78)";maskContext.fillStyle="rgba(255,70,90,.78)";}
    maskContext.lineWidth=size;maskContext.lineCap="round";maskContext.lineJoin="round";
    maskContext.beginPath();maskContext.moveTo(a.x,a.y);maskContext.lineTo(b.x,b.y);maskContext.stroke();
    maskContext.beginPath();maskContext.arc(b.x,b.y,size/2,0,Math.PI*2);maskContext.fill();
    maskContext.restore();maskCanvas.dataset.used="true";
  }
  function clearMask(){if(maskContext)maskContext.clearRect(0,0,maskCanvas.width,maskCanvas.height);if(maskCanvas){maskCanvas.dataset.used="false";maskCanvas.style.display="none";}setMaskMode("none");}
  $("#aiMaskBrush").addEventListener("click",()=>setMaskMode(maskMode==="brush"?"none":"brush"));
  $("#aiMaskEraser").addEventListener("click",()=>setMaskMode(maskMode==="eraser"?"none":"eraser"));
  $("#aiMaskStop").addEventListener("click",()=>setMaskMode("none"));
  $("#aiClearMask").addEventListener("click",clearMask);
  $("#aiBrushSize").addEventListener("input",event=>{brushSize=Number(event.target.value);$("#aiBrushSizeVal").textContent=brushSize+" px";});
  function endMaskStroke(){maskDrawing=false;lastMaskPoint=null;}

  async function loadLamaSession(){
    if(!lamaSessionPromise){
      lamaSessionPromise=(async()=>{
        const ort=await loadOrt();
        const model=await fetchModel(MODEL_URLS.lama,{minBytes:50000000,maxBytes:70000000,sha256:HASHES.lama,progress:true,label:"Downloading LaMa object-removal model…"});
        progress("Preparing LaMa model…",0,false);
        return ort.InferenceSession.create(model,{executionProviders:["wasm"],graphOptimizationLevel:"all"});
      })().catch(error=>{lamaSessionPromise=null;throw error;});
    }
    return lamaSessionPromise;
  }
  $("#aiRemoveObject").addEventListener("click",()=>withBusy("Preparing object removal…",async()=>{
    const source=requirePixelLimit(currentPhoto(),MAX_LAMA_SOURCE_PIXELS,"Object removal");
    if(!maskCanvas||maskCanvas.dataset.used!=="true")throw new Error("Paint over the object first using the Brush tool.");
    const maskData=maskContext.getImageData(0,0,maskCanvas.width,maskCanvas.height).data;
    let marked=0;for(let i=3;i<maskData.length;i+=4)if(maskData[i]>32)marked++;
    if(!marked)throw new Error("Paint over the object first using the Brush tool.");
    const ort=await loadOrt(),session=await loadLamaSession();
    progress("Preparing 512 × 512 image and mask…",0,false);
    const inputCanvas=document.createElement("canvas");inputCanvas.width=512;inputCanvas.height=512;
    const fit=Math.min(512/source.width,512/source.height);
    const fittedWidth=Math.max(1,Math.round(source.width*fit)),fittedHeight=Math.max(1,Math.round(source.height*fit));
    const offsetX=Math.floor((512-fittedWidth)/2),offsetY=Math.floor((512-fittedHeight)/2);
    const inputContext=inputCanvas.getContext("2d",{willReadFrequently:true});
    inputContext.fillStyle="#000";inputContext.fillRect(0,0,512,512);
    inputContext.drawImage(source,0,0,source.width,source.height,offsetX,offsetY,fittedWidth,fittedHeight);
    const imageData=inputContext.getImageData(0,0,512,512).data;
    const maskSmall=document.createElement("canvas");maskSmall.width=512;maskSmall.height=512;
    const mctx=maskSmall.getContext("2d",{willReadFrequently:true});
    mctx.drawImage(maskCanvas,0,0,maskCanvas.width,maskCanvas.height,offsetX,offsetY,fittedWidth,fittedHeight);
    const smallMask=mctx.getImageData(0,0,512,512).data;
    const plane=512*512,tensorData=new Float32Array(plane*4);
    for(let i=0;i<plane;i++){
      const p=i*4,masked=smallMask[p+3]>28;
      tensorData[i]=masked?0:imageData[p]/255;
      tensorData[plane+i]=masked?0:imageData[p+1]/255;
      tensorData[plane*2+i]=masked?0:imageData[p+2]/255;
      tensorData[plane*3+i]=masked?1:0;
    }
    progress("LaMa is filling the marked area…",0,false);
    const tensor=new ort.Tensor("float32",tensorData,[1,4,512,512]);
    const feeds={};feeds[session.inputNames[0]]=tensor;
    const outputs=await session.run(feeds),prediction=outputs[session.outputNames[0]];
    const outCanvas=document.createElement("canvas");outCanvas.width=512;outCanvas.height=512;
    const outCtx=outCanvas.getContext("2d"),outImage=outCtx.createImageData(512,512);
    for(let i=0;i<plane;i++){
      const p=i*4;outImage.data[p]=Math.max(0,Math.min(255,Math.round(prediction.data[i]*255)));
      outImage.data[p+1]=Math.max(0,Math.min(255,Math.round(prediction.data[plane+i]*255)));
      outImage.data[p+2]=Math.max(0,Math.min(255,Math.round(prediction.data[plane*2+i]*255)));
      outImage.data[p+3]=255;
    }
    outCtx.putImageData(outImage,0,0);
    const generated=document.createElement("canvas");generated.width=source.width;generated.height=source.height;
    generated.getContext("2d").drawImage(outCanvas,offsetX,offsetY,fittedWidth,fittedHeight,0,0,source.width,source.height);
    const hardMask=document.createElement("canvas");hardMask.width=source.width;hardMask.height=source.height;
    const hardContext=hardMask.getContext("2d",{willReadFrequently:true});
    const binary=hardContext.createImageData(source.width,source.height);
    const originalMask=maskContext.getImageData(0,0,maskCanvas.width,maskCanvas.height).data;
    for(let i=0;i<originalMask.length;i+=4){const alpha=originalMask[i+3]>28?255:0;binary.data[i]=binary.data[i+1]=binary.data[i+2]=255;binary.data[i+3]=alpha;}
    hardContext.putImageData(binary,0,0);
    const feathered=document.createElement("canvas");feathered.width=source.width;feathered.height=source.height;
    const featherContext=feathered.getContext("2d");featherContext.filter="blur(10px)";featherContext.drawImage(hardMask,0,0);featherContext.filter="none";
    const generatedMasked=document.createElement("canvas");generatedMasked.width=source.width;generatedMasked.height=source.height;
    const genContext=generatedMasked.getContext("2d");genContext.drawImage(generated,0,0);genContext.globalCompositeOperation="destination-in";genContext.drawImage(feathered,0,0);
    const result=document.createElement("canvas");result.width=source.width;result.height=source.height;
    const resultContext=result.getContext("2d");resultContext.drawImage(source,0,0);resultContext.drawImage(generatedMasked,0,0);
    displayResult(result,"snaplab-object-removed.png","Object removal · "+source.width+" × "+source.height+" px");
    setMaskMode("none");
  }));

  // 3) Real-ESRGAN ×4. The browser model is limited to 512 px input for predictable memory use.
  async function loadUpscalerSession(){
    if(!realesrSessionPromise){
      realesrSessionPromise=(async()=>{
        const ort=await loadOrt();
        if(navigator.gpu){
          try{
            const fp16=await fetchModel(MODEL_URLS.realesrFp16,{minBytes:2000000,maxBytes:3000000,sha256:HASHES.realesrFp16,progress:true,label:"Downloading Real-ESRGAN GPU model…"});
            progress("Starting WebGPU upscaler…",0,false);
            const session=await ort.InferenceSession.create(fp16,{executionProviders:["webgpu"],graphOptimizationLevel:"all"});
            return session;
          }catch(error){console.warn("WebGPU upscaler unavailable; trying the CPU model.",error);}
        }
        const fp32=await fetchModel(MODEL_URLS.realesrFp32,{minBytes:4000000,maxBytes:5500000,sha256:HASHES.realesrFp32,progress:true,label:"Downloading Real-ESRGAN CPU model…"});
        progress("Starting CPU upscaler…",0,false);
        return ort.InferenceSession.create(fp32,{executionProviders:["wasm"],graphOptimizationLevel:"all"});
      })().catch(error=>{realesrSessionPromise=null;throw error;});
    }
    return realesrSessionPromise;
  }
  $("#aiUpscale").addEventListener("click",()=>withBusy("Preparing Real-ESRGAN upscaler…",async()=>{
    const source=currentPhoto(),ort=await loadOrt(),session=await loadUpscalerSession();
    const scale=Math.min(1,512/Math.max(source.width,source.height));
    const width=Math.max(1,Math.round(source.width*scale)),height=Math.max(1,Math.round(source.height*scale));
    const inputCanvas=document.createElement("canvas");inputCanvas.width=width;inputCanvas.height=height;
    const inputContext=inputCanvas.getContext("2d",{willReadFrequently:true});inputContext.drawImage(source,0,0,width,height);
    const image=inputContext.getImageData(0,0,width,height).data,plane=width*height,values=new Float32Array(plane*3);
    for(let i=0;i<plane;i++){const p=i*4;values[i]=image[p]/255;values[plane+i]=image[p+1]/255;values[plane*2+i]=image[p+2]/255;}
    progress("Upscaling locally…",0,false);
    const tensor=new ort.Tensor("float32",values,[1,3,height,width]);
    const feeds={};feeds[session.inputNames[0]]=tensor;
    const outputs=await session.run(feeds),prediction=outputs[session.outputNames[0]];
    const dims=prediction.dims,outHeight=dims[dims.length-2],outWidth=dims[dims.length-1],outPlane=outWidth*outHeight;
    const outCanvas=document.createElement("canvas");outCanvas.width=outWidth;outCanvas.height=outHeight;
    const outCtx=outCanvas.getContext("2d"),outImage=outCtx.createImageData(outWidth,outHeight);
    for(let i=0;i<outPlane;i++){
      const p=i*4;outImage.data[p]=Math.round(Math.max(0,Math.min(1,prediction.data[i]))*255);
      outImage.data[p+1]=Math.round(Math.max(0,Math.min(1,prediction.data[outPlane+i]))*255);
      outImage.data[p+2]=Math.round(Math.max(0,Math.min(1,prediction.data[outPlane*2+i]))*255);
      outImage.data[p+3]=255;
    }
    outCtx.putImageData(outImage,0,0);
    displayResult(outCanvas,"snaplab-upscaled-4x.png","4× AI upscale · "+outWidth+" × "+outHeight+" px (source resized to "+width+" × "+height+")");
  }));

  $("#aiDownloadResult").addEventListener("click",()=>{
    if(!currentResultBlob)return;
    const url=URL.createObjectURL(currentResultBlob),link=document.createElement("a");
    link.href=url;link.download=currentResultName;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
  $("#aiOpenResult").addEventListener("click",()=>{
    if(!currentResultBlob)return;
    if(currentResultBlob.size>35*1024*1024){
      notify("This AI result is larger than the editor's 35 MB import limit. Download the PNG instead.");
      return;
    }
    if(typeof File!=="function"||typeof DataTransfer!=="function"){
      notify("This browser cannot reopen generated files automatically. Use Download result instead.");
      return;
    }
    try{
      const file=new File([currentResultBlob],currentResultName,{type:currentResultBlob.type||"image/png"});
      const transfer=new DataTransfer();
      transfer.items.add(file);
      fileInput.files=transfer.files;
      fileInput.dispatchEvent(new Event("change",{bubbles:true}));
      const adjustTab=document.querySelector('.tool-tab[data-tab="adjust"]');
      if(adjustTab)adjustTab.click();
      notify("AI result opened in the main editor. Continue with adjustments, filters, crop or Studio+.");
    }catch(error){
      console.error("SnapLab AI result import:",error);
      notify("Could not open the AI result in this browser. Download the PNG instead.");
    }
  });
  $("#aiDismissResult").addEventListener("click",()=>{
    $("#aiResult").hidden=true;$("#aiResultPreview").removeAttribute("src");
    currentResultBlob=null;$("#aiDownloadResult").disabled=true;$("#aiOpenResult").disabled=true;
    if(currentResultUrl)URL.revokeObjectURL(currentResultUrl);currentResultUrl=null;
  });

  function resetMaskForNewPhoto(){
    if(maskCanvas){maskCanvas.width=photo.width||1;maskCanvas.height=photo.height||1;maskContext=maskCanvas.getContext("2d",{willReadFrequently:true});maskCanvas.dataset.used="false";maskCanvas.style.display="none";}
    setMaskMode("none");
  }
  fileInput.addEventListener("change",()=>setTimeout(resetMaskForNewPhoto,200));
  const compareButton=$("#compareBtn");
  if(compareButton)new MutationObserver(syncMaskCanvas).observe(compareButton,{attributes:true,attributeFilter:["aria-pressed"]});
  const aiTab=document.querySelector('.tool-tab[data-tab="ai"]');
  document.querySelectorAll(".tool-tab").forEach(tab=>tab.addEventListener("click",()=>{
    if(tab.dataset.tab==="ai"){
      const retouchMode=$("#retouchMode");
      if(retouchMode)retouchMode.value="none";
      window.SnapLabPhase2?.setRetouchMode("none");
    }else if(maskMode!=="none"){
      setMaskMode("none");
    }
  }));
  const mutationObserver=new MutationObserver(syncMaskCanvas);
  mutationObserver.observe(photo,{attributes:true,attributeFilter:["width","height"]});
  const resizeObserver=new ResizeObserver(syncMaskCanvas);resizeObserver.observe(photo);
  window.addEventListener("resize",syncMaskCanvas);
  window.addEventListener("beforeunload",()=>{
    if(currentResultUrl)URL.revokeObjectURL(currentResultUrl);
    [lamaSessionPromise,realesrSessionPromise].forEach(promise=>promise&&promise.then(session=>session&&session.release()).catch(()=>{}));
  });
  $("#aiBrushSizeVal").textContent=brushSize+" px";
  notify("AI Studio is ready. Model weights are requested only after you start a tool.");
})();