(function(){
  "use strict";
  const $=selector=>document.querySelector(selector);
  const THEME_KEY="snaplab-theme";
  const PRESET_KEY="snaplab-custom-presets";
  const toast=message=>{
    const node=$("#toast");if(!node)return;
    node.textContent=message;node.classList.add("show");
    clearTimeout(node._phaseTimer);
    node._phaseTimer=setTimeout(()=>node.classList.remove("show"),2400);
  };
  function readStored(key,fallback){
    try{const value=localStorage.getItem(key);return value===null?fallback:JSON.parse(value);}
    catch(error){return fallback;}
  }
  function applyTheme(theme,save){
    const selected=theme==="dark"?"dark":"light";
    document.documentElement.dataset.theme=selected;
    document.documentElement.style.colorScheme=selected;
    const button=$("#themeToggle");
    if(button){
      button.textContent=selected==="dark"?"☀":"☾";
      button.title=selected==="dark"?"Switch to light theme":"Switch to dark theme";
      button.setAttribute("aria-label",button.title);
      button.setAttribute("aria-pressed",String(selected==="dark"));
    }
    const meta=$('meta[name="theme-color"]');
    if(meta)meta.content=selected==="dark"?"#111827":"#f4f5f8";
    if(save){try{localStorage.setItem(THEME_KEY,selected);}catch(error){toast("Theme changed, but this browser could not save the preference.");}}
  }
  const savedTheme=readStored(THEME_KEY,null);
  const initialTheme=savedTheme==="dark"||savedTheme==="light"?savedTheme:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
  applyTheme(initialTheme,false);
  $("#themeToggle")?.addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark",true));

  const dialog=$("#shortcutsDialog");
  function openShortcuts(){if(dialog&&!dialog.open)dialog.showModal();}
  function closeShortcuts(){if(dialog&&dialog.open)dialog.close();}
  $("#shortcutsHelpBtn")?.addEventListener("click",openShortcuts);
  $("#closeShortcuts")?.addEventListener("click",closeShortcuts);
  dialog?.addEventListener("click",event=>{if(event.target===dialog)closeShortcuts();});

  const nameInput=$("#customPresetName"),list=$("#customPresetList"),count=$("#customPresetCount");
  const validPreset=value=>value&&typeof value==="object"&&["brightness","contrast","saturation","warmth","blur"].every(key=>Number.isFinite(Number(value[key])));
  function loadPresets(){
    const value=readStored(PRESET_KEY,[]);
    return Array.isArray(value)?value.filter(item=>item&&typeof item.name==="string"&&validPreset(item.values)).slice(0,12):[];
  }
  let presets=loadPresets();
  function persistPresets(){
    try{localStorage.setItem(PRESET_KEY,JSON.stringify(presets));return true;}
    catch(error){toast("Could not save presets. Check this device's browser storage.");return false;}
  }
  function renderPresets(){
    if(!list)return;
    list.replaceChildren();
    if(count)count.textContent=presets.length+" / 12";
    if(!presets.length){
      const empty=document.createElement("span");empty.className="text-help";empty.textContent="Your saved looks will appear here.";list.appendChild(empty);return;
    }
    presets.forEach((preset,index)=>{
      const row=document.createElement("div");row.className="custom-preset-item";
      const apply=document.createElement("button");apply.type="button";apply.className="preset custom-preset-apply";apply.textContent=preset.name;
      apply.addEventListener("click",()=>window.SnapLabEditor?.applyCustomPreset(preset.values,preset.name));
      const remove=document.createElement("button");remove.type="button";remove.className="custom-preset-delete";remove.textContent="×";remove.title="Delete "+preset.name;remove.setAttribute("aria-label","Delete "+preset.name);
      remove.addEventListener("click",()=>{
        presets.splice(index,1);
        if(persistPresets()){renderPresets();toast("Preset deleted.");}
      });
      row.append(apply,remove);list.appendChild(row);
    });
  }
  function saveCurrentPreset(){
    const name=(nameInput?.value||"").trim().replace(/\s+/g," ").slice(0,28);
    if(!name){toast("Give your preset a name first.");nameInput?.focus();return;}
    if(!window.SnapLabEditor?.hasImage()){toast("Choose a photo before saving a preset.");return;}
    const values=window.SnapLabEditor.getPresetValues();
    const existing=presets.findIndex(item=>item.name.toLowerCase()===name.toLowerCase());
    if(existing<0&&presets.length>=12){toast("You can save up to 12 custom presets.");return;}
    if(existing>=0)presets[existing]={name,values};
    else presets.push({name,values});
    if(persistPresets()){renderPresets();nameInput.value="";toast("Saved "+name+" on this device.");}
  }
  $("#saveCustomPreset")?.addEventListener("click",saveCurrentPreset);
  nameInput?.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();saveCurrentPreset();}});
  renderPresets();

  const isTyping=target=>target instanceof HTMLElement&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  document.addEventListener("keydown",event=>{
    if(event.defaultPrevented||event.altKey||isTyping(event.target))return;
    const key=event.key.toLowerCase();
    if(key==="?"||(key==="/"&&event.shiftKey)){event.preventDefault();openShortcuts();return;}
    if(event.ctrlKey||event.metaKey)return;
    if(key==="d"){event.preventDefault();applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark",true);return;}
    if(key==="b"){event.preventDefault();window.SnapLabEditor?.toggleCompare();return;}
    if(/^[1-5]$/.test(key)){
      const tab=document.querySelector('.tool-tab[data-tab="'+(["adjust","filters","crop","text","studio"][Number(key)-1])+'"]');
      if(tab){event.preventDefault();tab.click();}
    }
  });
})();