let instalacaoPendente = null;

const janela = document.getElementById("install-overlay");
const botaoInstalar = document.getElementById("install-action");
const botaoDepois = document.getElementById("install-later");

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  instalacaoPendente = event;
});

function fecharJanela() {
  janela?.classList.remove("show");
  try {
    sessionStorage.setItem("deliciasJanelaVista", "sim");
  } catch (e) {}
}

botaoDepois?.addEventListener("click", fecharJanela);

botaoInstalar?.addEventListener("click", async () => {
  if (!instalacaoPendente) {
    alert("Para instalar, abra o menu do navegador (⋮) e escolha 'Instalar aplicativo' ou 'Adicionar à tela inicial'.");
    return;
  }

  instalacaoPendente.prompt();
  await instalacaoPendente.userChoice;
  instalacaoPendente = null;
  fecharJanela();
});

window.addEventListener("appinstalled", fecharJanela);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(console.error);
  });
}

window.addEventListener("load", () => {
  let jaViu = false;
  try {
    jaViu = sessionStorage.getItem("deliciasJanelaVista") === "sim";
  } catch (e) {}

  const jaInstalado = window.matchMedia("(display-mode: standalone)").matches;

  if (!jaViu && !jaInstalado) {
    setTimeout(() => janela?.classList.add("show"), 900);
  }
});
