// "Modo app": o site aberto pelo ícone da tela inicial (PWA instalado).
//
// O script abaixo roda no <head>, antes da primeira pintura, e marca o <html>:
//   data-app     aberto como app → o CSS troca o rodapé pela barra de abas,
//                esconde a capa de rolagem do site etc. (globals.css, "App")
//   data-splash  primeira tela desta abertura do app, na capa → o lírio
//                desabrocha sozinho por alguns segundos (AppLaunch)
// Também guarda o convite de instalação do Chrome (beforeinstallprompt), que
// pode chegar antes de o React carregar.
export const APP_MODE_SCRIPT = `(function(){try{var d=document.documentElement,m=function(q){return window.matchMedia(q).matches};
window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__lirismoInstall=e;window.dispatchEvent(new Event("lirismo:instalavel"))});
if(!(m("(display-mode: standalone)")||m("(display-mode: fullscreen)")||navigator.standalone===true))return;
d.setAttribute("data-app","");
var s=window.sessionStorage;if(s.getItem("lirismo:aberto"))return;s.setItem("lirismo:aberto","1");
if(location.pathname==="/"&&!m("(prefers-reduced-motion: reduce)"))d.setAttribute("data-splash","");
}catch(e){}})();`;

/** Aberto como app instalado? (lê a marca que o script do <head> pôs.) */
export function isAppMode(): boolean {
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-app");
}

/** Evento disparado quando a abertura animada do app termina (ou não acontece). */
export const LAUNCH_DONE_EVENT = "lirismo:abertura-concluida";

/** A abertura animada ainda está na tela? */
export function isLaunching(): boolean {
  return typeof document !== "undefined" && document.documentElement.hasAttribute("data-splash");
}

/** O convite de instalação guardado pelo script do <head> (Chrome, Edge, Samsung). */
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    __lirismoInstall?: InstallPromptEvent | null;
  }
  interface Navigator {
    /** Safari do iPhone: true quando aberto pela tela inicial. */
    standalone?: boolean;
  }
}
