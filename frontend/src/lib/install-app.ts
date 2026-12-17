/** Shared by server and browser code. The rest is in store/install.ts. */

/** Runs before the page's own code, because the browser sends this event only once. */
export const catchInstallPrompt = `addEventListener("beforeinstallprompt",(e)=>{e.preventDefault();window.installPrompt=e});addEventListener("appinstalled",()=>{delete window.installPrompt})`;

/** Hides its element inside the installed app. */
export const hiddenInApp = "[@media(display-mode:standalone)]:hidden";
