(function(){
  "use strict";
  const $=selector=>document.querySelector(selector);
  const photo=$("#photoCanvas"),studio=$("#studioOverlay"),fileInput=$("#fileInput");
  const widthInput=$("#resizeWidth"),heightInput=$("#resizeHeight"),lockInput=$("#resizeLockRatio");
  const presetInput=$("#resizePreset"),estimate=$("#resizeEstimate");
  const downloadButton=$("#resizeDownloadBtn"),useButton=$("#resizeUseBtn");
  if(!photo||!studio||!fileInput||!widthInput||!heightInput||!estimate||!downloadButton||!useButton)return;

  const MAX_RESIZE_PIXELS=16000000;
  const MAX_RESIZE_SIDE=12000;
  const MAX_IMPORT_BYTES=35*1024*1024;
  let aspectRatio=1,busy=false,lastWidth=0,lastHeight=0;

  function currentDims(){return {width:photo.width,height:photo.height};}
  function compareActive(){return $("#compareBtn")?.getAttribute("aria-pressed")==="true";}
  function setInfo(message){estimate.textContent=message;}
  function rounded(value){return Math.max(1,Math.round(value));}
  function safeName(){
    return ($("#fileInfo")?.textContent||"snaplab-photo")
      .replace(/\.[^/.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-")||"snaplab-photo";
  }
  function validNumber(value){return Number.isFinite(value)&&Number.isInteger(value)&&value>0;}
  function readTarget(){return {width:Number(widthInput.value),height:Number(heightInput.value)};}
  function updateEstimate(){
    const d=currentDims(),target=readTarget();
    const hasPhoto=d.width>0&&d.height>0,compare=compareActive();
    const valid=validNumber(target.width)&&validNumber(target.height);
    const pixels=valid?target.width*target.height:0;
    const tooLarge=valid&&(target.width>MAX_RESIZE_SIDE||target.height>MAX_RESIZE_SIDE||pixels>MAX_RESIZE_PIXELS);
    if(!hasPhoto)setInfo("Choose a photo to see the output dimensions.");
    else if(compare)setInfo("Exit Compare mode before creating a resized copy.");
    else if(!valid)setInfo("Enter a valid width and height in pixels.");
    else if(tooLarge)setInfo("This output is over the safe limit. Maximum: 12,000 px per side and 16 megapixels.");
    else setInfo(target.width.toLocaleString()+" × "+target.height.toLocaleString()+" px · "+(pixels/1000000).toFixed(2)+" MP · "+(pixels<=d.width*d.height?"same size or smaller":"larger than current image")+".");
    const disabled=busy||!hasPhoto||compare||!valid||tooLarge;
    downloadButton.disabled=disabled;useButton.disabled=disabled;
  }
  function syncFromPhoto(){
    const d=currentDims();if(!d.width||!d.height)return;
    if(d.width===lastWidth&&d.height===lastHeight)return;
    lastWidth=d.width;lastHeight=d.height;aspectRatio=d.width/d.height;
    widthInput.value=String(d.width);heightInput.value=String(d.height);
    lockInput.checked=true;presetInput.value="original";updateEstimate();
  }
  function setTarget(width,height){
    widthInput.value=String(rounded(width));heightInput.value=String(rounded(height));
    presetInput.value="original";updateEstimate();
  }
  function applyPreset(value){
    const d=currentDims();if(!d.width||!d.height)return;
    let scale=1;
    if(value==="ai-background")scale=Math.min(scale,Math.sqrt(6000000/(d.width*d.height)));
    else if(value==="ai-object")scale=Math.min(scale,Math.sqrt(4000000/(d.width*d.height)));
    else if(["2048","1280","800"].includes(value))scale=Math.min(scale,Number(value)/Math.max(d.width,d.height));
    setTarget(Math.floor(d.width*scale),Math.floor(d.height*scale));
    presetInput.value=value;aspectRatio=d.width/d.height;
  }
  widthInput.addEventListener("input",()=>{
    const width=Number(widthInput.value);
    if(lockInput.checked&&validNumber(width))heightInput.value=String(rounded(width/aspectRatio));
    presetInput.value="custom";updateEstimate();
  });
  heightInput.addEventListener("input",()=>{
    const height=Number(heightInput.value);
    if(lockInput.checked&&validNumber(height))widthInput.value=String(rounded(height*aspectRatio));
    presetInput.value="custom";updateEstimate();
  });
  lockInput.addEventListener("change",()=>{
    if(lockInput.checked){const width=Number(widthInput.value);if(validNumber(width))heightInput.value=String(rounded(width/aspectRatio));}
    updateEstimate();
  });
  presetInput.addEventListener("change",()=>applyPreset(presetInput.value));

  function visible(layer){
    if(!layer||layer.hidden||layer.style.visibility==="hidden")return false;
    const computed=window.getComputedStyle(layer);
    return computed.display!=="none"&&computed.visibility!=="hidden";
  }
  function compose(width,height,mime){
    if(!photo.width||!photo.height||photo.hidden||compareActive())throw new Error("Return to the edited photo before resizing.");
    const output=document.createElement("canvas");output.width=width;output.height=height;
    const context=output.getContext("2d",{alpha:true});
    if(!context)throw new Error("The browser could not allocate the resized canvas.");
    context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";
    if(mime==="image/jpeg"){context.fillStyle="#ffffff";context.fillRect(0,0,width,height);}
    const retouch=$("#retouchOverlay");
    [photo,retouch,studio].forEach(layer=>{
      if(!visible(layer))return;
      const opacity=Number(layer.style.opacity||1);
      context.globalAlpha=Number.isFinite(opacity)?Math.max(0,Math.min(1,opacity)):1;
      context.drawImage(layer,0,0,width,height);
    });
    context.globalAlpha=1;return output;
  }
  function makeBlob(canvas,mime,quality){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not encode the resized image. Try JPG / WEBP or smaller dimensions.")),mime,mime==="image/png"?undefined:quality);
    });
  }
  function selectedMime(){
    const value=$("#exportFormat")?.value;
    return value==="image/jpeg"?"image/jpeg":value==="image/webp"?"image/webp":"image/png";
  }
  function extension(mime){return mime==="image/jpeg"?"jpg":mime==="image/webp"?"webp":"png";}
  async function createResizedBlob(){
    updateEstimate();
    const target=readTarget(),pixels=target.width*target.height;
    if(!validNumber(target.width)||!validNumber(target.height)||target.width>MAX_RESIZE_SIDE||target.height>MAX_RESIZE_SIDE||pixels>MAX_RESIZE_PIXELS)
      throw new Error("Choose valid dimensions up to 12,000 px per side and 16 megapixels.");
    const mime=selectedMime(),quality=(Number($("#studioQuality")?.value)||90)/100;
    return makeBlob(compose(target.width,target.height,mime),mime,quality);
  }
  async function run(action){
    if(busy)return;
    busy=true;updateEstimate();
    let finalStatus="";
    try{
      const blob=await createResizedBlob(),actualMime=blob.type||selectedMime();
      const filename=safeName()+"-resized."+extension(actualMime);
      if(action==="download"){
        const url=URL.createObjectURL(blob),anchor=document.createElement("a");
        anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1500);
        finalStatus="Downloaded "+widthInput.value+" × "+heightInput.value+" px resized copy.";
      }else{
        if(typeof DataTransfer!=="function")throw new Error("This browser cannot reopen a generated image automatically. Download the resized copy instead.");
        if(blob.size>MAX_IMPORT_BYTES)throw new Error("This file is larger than the editor's 35 MB import limit. Choose JPG / WEBP or reduce the dimensions.");
        const file=new File([blob],filename,{type:actualMime}),transfer=new DataTransfer();
        transfer.items.add(file);fileInput.files=transfer.files;
        fileInput.dispatchEvent(new Event("change",{bubbles:true}));
        const aiTab=$('.tool-tab[data-tab="ai"]');if(aiTab)aiTab.click();
        finalStatus="Resized copy opened in the editor. AI Studio is ready; choose the tool that matches your image.";
      }
    }catch(error){
      finalStatus=error&&error.message?error.message:"Could not create the resized copy.";
    }finally{
      busy=false;updateEstimate();
      if(finalStatus)setInfo(finalStatus);
    }
  }
  downloadButton.addEventListener("click",()=>run("download"));
  useButton.addEventListener("click",()=>run("use"));

  const observer=new MutationObserver(syncFromPhoto);
  observer.observe(photo,{attributes:true,attributeFilter:["width","height"]});
  fileInput.addEventListener("change",()=>{
    lastWidth=0;lastHeight=0;setTimeout(syncFromPhoto,300);setTimeout(syncFromPhoto,1000);
  });
  $("#stage")?.addEventListener("drop",()=>{lastWidth=0;lastHeight=0;});
  syncFromPhoto();updateEstimate();
})();