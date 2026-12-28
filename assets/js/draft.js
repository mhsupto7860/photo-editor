(function(){
  "use strict";
  const $=selector=>document.querySelector(selector);
  const DB_NAME="snaplab-local-recovery";
  const DB_VERSION=1;
  const STORE_NAME="drafts";
  const RECORD_KEY="latest";
  const MAX_DRAFT_BYTES=32*1024*1024;
  const AUTO_SAVE_DELAY=2200;
  const photo=$("#photoCanvas"),fileInput=$("#fileInput");
  const status=$("#draftStatus"),restoreButton=$("#restoreDraftBtn");
  const saveButton=$("#saveDraftBtn"),deleteButton=$("#deleteDraftBtn");
  if(!photo||!fileInput||!status||!restoreButton||!saveButton||!deleteButton)return;

  let dbPromise=null,timer=null,revision=0,saving=false,queued=false,restoring=false,deleting=false;
  let currentRecord=null;
  function setStatus(message){status.textContent=message;}
  function openDb(){
    if(!("indexedDB" in window))return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
    if(dbPromise)return dbPromise;
    dbPromise=new Promise((resolve,reject)=>{
      const request=indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded=()=>{
        const db=request.result;
        if(!db.objectStoreNames.contains(STORE_NAME))db.createObjectStore(STORE_NAME,{keyPath:"id"});
      };
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error||new Error("Could not open local draft storage."));
      request.onblocked=()=>reject(new Error("Local draft storage is blocked by another browser tab."));
    });
    return dbPromise;
  }
  async function readDraft(){
    const db=await openDb();
    return new Promise((resolve,reject)=>{
      const request=db.transaction(STORE_NAME,"readonly").objectStore(STORE_NAME).get(RECORD_KEY);
      request.onsuccess=()=>resolve(request.result||null);
      request.onerror=()=>reject(request.error||new Error("Could not read the local draft."));
    });
  }
  async function writeDraft(record){
    const db=await openDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,"readwrite");
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error||new Error("Could not save the local draft."));
      tx.onabort=()=>reject(tx.error||new Error("Local draft saving was interrupted."));
    });
  }
  async function removeDraft(){
    const db=await openDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,"readwrite");
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error||new Error("Could not delete the local draft."));
      tx.onabort=()=>reject(tx.error||new Error("Local draft deletion was interrupted."));
    });
  }
  function setRecord(record){
    currentRecord=record||null;
    restoreButton.disabled=!currentRecord;
    deleteButton.disabled=!currentRecord;
    if(!currentRecord){
      setStatus("No saved draft yet. Your edits will be saved in this browser after a short pause.");
      return;
    }
    const when=new Date(currentRecord.savedAt);
    const date=Number.isNaN(when.getTime())?"recently":when.toLocaleString();
    const size=(currentRecord.blob.size/1024/1024).toFixed(1);
    setStatus("Recovery draft saved "+date+" · "+size+" MB · "+currentRecord.width+" × "+currentRecord.height+" px.");
  }
  function makeFilename(record){
    const mime=record.blob.type||"image/webp";
    const extension=mime==="image/png"?"png":mime==="image/jpeg"?"jpg":"webp";
    const base=(record.name||"snaplab-photo").replace(/\.[^/.]+$/,"").replace(/[^a-z0-9_-]+/gi,"-")||"snaplab-photo";
    return base+"-recovery."+extension;
  }
  function canSave(){
    if(!window.SnapLabEditor?.hasImage())return false;
    if($("#compareBtn")?.getAttribute("aria-pressed")==="true"){
      setStatus("Return to the edited photo before saving a recovery draft.");
      return false;
    }
    return true;
  }
  function requestSave(){
    if(restoring||deleting||!canSave())return;
    revision++;
    clearTimeout(timer);
    setStatus("Auto-saving a recovery snapshot on this device…");
    timer=setTimeout(()=>saveDraft(false),AUTO_SAVE_DELAY);
  }
  async function saveDraft(manual){
    if(restoring||deleting||!canSave())return;
    clearTimeout(timer);
    if(saving){queued=true;return;}
    saving=true;
    const snapshotRevision=revision;
    try{
      if(!window.SnapLabStudio?.createRecoveryBlob)throw new Error("The recovery image composer is not ready. Reload the app and try again.");
      const blob=await window.SnapLabStudio.createRecoveryBlob();
      if(snapshotRevision!==revision){queued=true;return;}
      if(!blob||!blob.size)throw new Error("The browser could not encode this recovery image.");
      if(blob.size>MAX_DRAFT_BYTES)throw new Error("This recovery image is over 32 MB. Choose a smaller export size or reduce the photo dimensions.");
      const record={
        id:RECORD_KEY,blob,
        name:$("#fileInfo")?.textContent||"snaplab-photo",
        width:Math.max(1,Math.round(photo.width*Math.min(1,2560/Math.max(photo.width,photo.height)))),
        height:Math.max(1,Math.round(photo.height*Math.min(1,2560/Math.max(photo.width,photo.height)))),savedAt:Date.now(),
        format:blob.type||"image/webp"
      };
      await writeDraft(record);
      if(snapshotRevision!==revision){queued=true;return;}
      setRecord(record);
      if(manual){
        const toast=$("#toast");
        if(toast){toast.textContent="Recovery draft saved on this device.";toast.classList.add("show");clearTimeout(toast._draftTimer);toast._draftTimer=setTimeout(()=>toast.classList.remove("show"),2400);}
      }
    }catch(error){
      console.warn("SnapLab local draft:",error);
      setStatus((error&&error.message)||"Could not save a local recovery draft. Check this browser's available storage.");
    }finally{
      saving=false;
      if(queued&&!deleting){queued=false;requestSave();}
    }
  }
  async function restoreDraft(){
    if(restoring)return;
    try{
      const record=currentRecord||await readDraft();
      if(!record?.blob)throw new Error("No recovery draft is available on this device.");
      if(typeof DataTransfer!=="function"||typeof File!=="function"){
        const url=URL.createObjectURL(record.blob),anchor=document.createElement("a");
        anchor.href=url;anchor.download=makeFilename(record);document.body.appendChild(anchor);anchor.click();anchor.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1500);
        setStatus("This browser cannot reopen a saved image automatically, so the recovery file was downloaded.");
        return;
      }
      const file=new File([record.blob],makeFilename(record),{type:record.blob.type||record.format||"image/webp"});
      const transfer=new DataTransfer();
      transfer.items.add(file);
      restoring=true;
      fileInput.files=transfer.files;
      fileInput.dispatchEvent(new Event("change",{bubbles:true}));
      setStatus("Recovery image opened. This is a flattened snapshot; layers and undo history are not restored separately.");
      const toast=$("#toast");
      if(toast){toast.textContent="Local recovery snapshot restored.";toast.classList.add("show");clearTimeout(toast._draftTimer);toast._draftTimer=setTimeout(()=>toast.classList.remove("show"),2400);}
      setTimeout(()=>{restoring=false;},1800);
    }catch(error){
      restoring=false;
      setStatus((error&&error.message)||"Could not restore the local draft.");
    }
  }
  async function deleteSavedDraft(){
    deleting=true;
    revision++;
    queued=false;
    clearTimeout(timer);
    try{
      await removeDraft();
      setRecord(null);
      setStatus("Local recovery draft deleted from this browser.");
    }catch(error){
      setStatus((error&&error.message)||"Could not delete the local draft.");
    }finally{deleting=false;}
  }

  saveButton.addEventListener("click",()=>{
    if(!canSave())return;
    revision++;
    saveDraft(true);
  });
  restoreButton.addEventListener("click",restoreDraft);
  deleteButton.addEventListener("click",deleteSavedDraft);

  const ignoredIds=new Set([
    "zoom","exportFormat","studioQuality","studioExportSize","themeToggle",
    "compareBtn","shortcutsHelpBtn","installBtn","browseBtn","topExportBtn",
    "downloadBtn","copyImageBtn","saveDraftBtn","restoreDraftBtn","deleteDraftBtn"
  ]);
  function isRelevantControl(target){
    if(!(target instanceof Element)||ignoredIds.has(target.id))return false;
    if(target.closest(".tool-tab"))return false;
    return !!target.closest("input,select,textarea");
  }
  document.addEventListener("input",event=>{if(isRelevantControl(event.target))requestSave();});
  document.addEventListener("change",event=>{if(isRelevantControl(event.target))requestSave();});
  document.addEventListener("click",event=>{
    const button=event.target instanceof Element?event.target.closest("button"):null;
    if(!button||ignoredIds.has(button.id)||button.closest(".tool-tab"))return;
    if(button.id==="undoBtn"||button.id==="redoBtn"||button.id==="resetBtn"||
       button.id==="resetPanel"||button.id==="applyCrop"||button.id==="studioApplyCrop"||
       button.id==="clearText"||button.id==="studioAddCaption"||button.id==="clearRetouch"||button.id==="studioClear"||
       button.id==="studioClearCaptions"||button.id==="studioResetFx"||
       button.id==="resizeUseBtn"||button.id==="aiOpenResult"||
       button.dataset.preset||button.dataset.sticker||button.classList.contains("custom-preset-apply")){
      requestSave();
    }
  });
  ["studioOverlay","retouchOverlay"].forEach(id=>{
    document.addEventListener("pointerup",event=>{
      if(event.target instanceof Element&&event.target.id===id)requestSave();
    });
  });
  const observer=new MutationObserver(()=>requestSave());
  observer.observe(photo,{attributes:true,attributeFilter:["width","height"]});
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden&&timer){clearTimeout(timer);timer=null;saveDraft(false);}
  });

  (async()=>{
    try{setRecord(await readDraft());}
    catch(error){
      restoreButton.disabled=true;deleteButton.disabled=true;
      setStatus("Local recovery is not available in this browser: "+(error.message||"storage access failed"));
    }
  })();
})();