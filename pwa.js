let instalacaoPendente = null;
let registroSW = null;
let atualizacaoAceita = false;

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

function mostrarAvisoAtualizacao() {
  if (document.getElementById("aviso-atualizacao")) return;

  const aviso = document.createElement("div");
  aviso.id = "aviso-atualizacao";

  aviso.style.cssText = `
    position:fixed;
    left:12px;
    right:12px;
    bottom:18px;
    z-index:999999;
    background:#171717;
    color:#fff;
    border:1px solid #d4af37;
    border-radius:14px;
    padding:16px;
    box-shadow:0 4px 20px #0009;
    text-align:center;
    font-family:Arial,sans-serif;
  `;

  const mensagem = document.createElement("div");
  mensagem.textContent = "✨ Uma nova versão do aplicativo está disponível!";
  mensagem.style.cssText = "margin-bottom:12px;font-weight:bold;";

  const atualizar = document.createElement("button");
  atualizar.textContent = "ATUALIZAR AGORA";
  atualizar.style.cssText = `
    background:#d4af37;
    color:#111;
    border:0;
    border-radius:8px;
    padding:12px 18px;
    font-weight:bold;
    margin:4px;
  `;

  const depois = document.createElement("button");
  depois.textContent = "DEPOIS";
  depois.style.cssText = `
    background:#444;
    color:white;
    border:0;
    border-radius:8px;
    padding:12px 18px;
    margin:4px;
  `;

  atualizar.addEventListener("click", () => {
    if (!registroSW?.waiting) return;

    atualizacaoAceita = true;
    registroSW.waiting.postMessage("ATIVAR_ATUALIZACAO");
    atualizar.textContent = "ATUALIZANDO...";
    atualizar.disabled = true;
  });

  depois.addEventListener("click", () => aviso.remove());

  aviso.append(mensagem, atualizar, depois);
  document.body.appendChild(aviso);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      registroSW = await navigator.serviceWorker.register("./sw.js", {
        updateViaCache: "none"
      });

      if (registroSW.waiting && navigator.serviceWorker.controller) {
        mostrarAvisoAtualizacao();
      }

      registroSW.addEventListener("updatefound", () => {
        const novoSW = registroSW.installing;
        if (!novoSW) return;

        novoSW.addEventListener("statechange", () => {
          if (
            novoSW.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            mostrarAvisoAtualizacao();
          }
        });
      });

      await registroSW.update();

      if (registroSW.waiting && navigator.serviceWorker.controller) {
        mostrarAvisoAtualizacao();
      }

    } catch (erro) {
      console.error("Erro ao verificar atualização:", erro);
    }
  });

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (atualizacaoAceita) {
      window.location.reload();
    }
  });
}

window.addEventListener("load", () => {
  const jaInstalado =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (!jaInstalado) {
    setTimeout(() => janela?.classList.add("show"), 900);
  }
});
