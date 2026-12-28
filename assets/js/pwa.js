(function(){
  "use strict";
  const installButton=document.getElementById("installBtn");
  let installPrompt=null;
  const isStandalone=()=>window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone===true;
  function showInstallButton(){if(installButton)installButton.hidden=isStandalone();}
  showInstallButton();
  window.addEventListener("beforeinstallprompt",event=>{
    event.preventDefault();
    installPrompt=event;
    showInstallButton();
  });
  if(installButton){
    installButton.addEventListener("click",async()=>{
      if(isStandalone()){installButton.hidden=true;return;}
      if(installPrompt){
        installPrompt.prompt();
        const result=await installPrompt.userChoice;
        installPrompt=null;
        if(result&&result.outcome==="accepted")installButton.hidden=true;
        return;
      }
      const isApple=/iphone|ipad|ipod/i.test(navigator.userAgent);
      const message=isApple
        ?"To install SnapLab: tap Share, then Add to Home Screen."
        :"To install SnapLab: open your browser menu and choose Install app or Add to Home screen.";
      const toast=document.getElementById("toast");
      if(toast){toast.textContent=message;toast.classList.add("show");clearTimeout(toast._timer);toast._timer=setTimeout(()=>toast.classList.remove("show"),4500);}
    });
  }
  window.addEventListener("appinstalled",()=>{
    if(installButton)installButton.hidden=true;
    installPrompt=null;
  });
  if("serviceWorker" in navigator && (location.protocol==="https:"||location.hostname==="localhost")){
    window.addEventListener("load",()=>{
      navigator.serviceWorker.register("./sw.js",{scope:"./"})
        .then(()=>console.info("SnapLab offline support is ready."))
        .catch(error=>console.warn("SnapLab offline support could not start:",error));
    });
  }
})();
