let instalacaoADM = null;
const botaoADM = document.getElementById("instalar-adm");

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  instalacaoADM = event;
});

botaoADM?.addEventListener("click", async () => {
  if (!instalacaoADM) {
    alert("Para instalar o ADM, abra o menu do Chrome (⋮) e escolha 'Instalar aplicativo' ou 'Adicionar à tela inicial'.");
    return;
  }

  instalacaoADM.prompt();
  await instalacaoADM.userChoice;
  instalacaoADM = null;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}
