const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

let pratos = [];
let editando = null;
let imagemAtual = "";

const campo = id => document.getElementById(id);
const lista = campo("lista");

function mensagem(texto) {
  campo("mensagem-login").textContent = texto;
}

async function carregarPratos() {
  lista.innerHTML = "<p>Carregando cardápio...</p>";

  const { data, error } = await supabaseClient
    .from("pratos")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    lista.innerHTML = "<p>Erro ao carregar os pratos.</p>";
    alert(error.message);
    return;
  }

  pratos = data || [];
  mostrar();
}

function mostrar() {
  lista.innerHTML = "";

  if (!pratos.length) {
    lista.innerHTML = "<p>Nenhum prato cadastrado.</p>";
    return;
  }

  pratos.forEach(prato => {
    const item = document.createElement("article");
    item.className = "prato";

    const precoNormal = prato.preco !== null && prato.preco !== ""
      ? Number(prato.preco)
      : null;

    const precoPromo = prato.preco_promocional !== null && prato.preco_promocional !== ""
      ? Number(prato.preco_promocional)
      : null;

    const promocaoValida = prato.promocao_ativa &&
      precoNormal !== null &&
      Number.isFinite(precoPromo) &&
      precoPromo > 0 &&
      precoPromo < precoNormal;

    const preco = promocaoValida
      ? `<del>${precoNormal.toLocaleString("pt-BR", {style:"currency",currency:"BRL"})}</del>
         <strong style="color:#d62828">${precoPromo.toLocaleString("pt-BR", {style:"currency",currency:"BRL"})}</strong>
         <span style="color:#d62828">🔥 PROMOÇÃO</span>`
      : precoNormal !== null
        ? precoNormal.toLocaleString("pt-BR", {style:"currency",currency:"BRL"})
        : "Preço a consultar";

    item.innerHTML = `
      ${prato.imagem ? `<img src="${escapar(prato.imagem)}" alt="${escapar(prato.nome)}">` : ""}
      <h3>${escapar(prato.nome)}</h3>
      <p>${escapar(prato.descricao)}</p>
      <p class="preco">${preco}</p>
      <p>${prato.ativo ? "Disponível" : "Indisponível"}</p>
      <button data-acao="editar">Editar</button>
      <button data-acao="status">${prato.ativo ? "Desativar" : "Ativar"}</button>
      <button data-acao="excluir">Excluir</button>
    `;

    item.querySelector('[data-acao="editar"]').onclick =
      () => editar(prato.id);

    item.querySelector('[data-acao="status"]').onclick =
      () => alterarStatus(prato);

    item.querySelector('[data-acao="excluir"]').onclick =
      () => excluir(prato);

    lista.appendChild(item);
  });
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, letra => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[letra]));
}

function limpar() {
  campo("nome").value = "";
  campo("descricao").value = "";
  campo("preco").value = "";
  campo("preco_promocional").value = "";
  campo("promocao_ativa").checked = false;
  campo("imagem").value = "";

  campo("preview-imagem").src = "";
  campo("preview-imagem").hidden = true;

  imagemAtual = "";
  editando = null;

  campo("titulo-form").textContent = "Cadastrar prato";
  campo("salvar").textContent = "Salvar prato";
  campo("cancelar").hidden = true;
}

function editar(id) {
  const prato = pratos.find(p => p.id === id);
  if (!prato) return;

  editando = id;
  imagemAtual = prato.imagem || "";

  campo("nome").value = prato.nome;
  campo("descricao").value = prato.descricao || "";
  campo("preco").value = prato.preco ?? "";
  campo("preco_promocional").value = prato.preco_promocional ?? "";
  campo("promocao_ativa").checked = prato.promocao_ativa === true;
  campo("imagem").value = "";

  const preview = campo("preview-imagem");
  preview.src = imagemAtual;
  preview.hidden = !imagemAtual;

  campo("titulo-form").textContent = "Editar prato";
  campo("salvar").textContent = "Salvar alterações";
  campo("cancelar").hidden = false;

  window.scrollTo({ top: 0, behavior: "smooth" });
}

campo("imagem").addEventListener("change", () => {
  const arquivo = campo("imagem").files[0];
  const preview = campo("preview-imagem");

  if (!arquivo) return;

  if (!arquivo.type.startsWith("image/")) {
    alert("Escolha um arquivo de imagem.");
    campo("imagem").value = "";
    return;
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    alert("A imagem deve ter no máximo 5 MB.");
    campo("imagem").value = "";
    return;
  }

  preview.src = URL.createObjectURL(arquivo);
  preview.hidden = false;
});

async function enviarImagem(arquivo) {
  const nomeSeguro = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const caminho = Date.now() + "-" + nomeSeguro;

  const { data, error } = await supabaseClient.storage
    .from("imagens-pratos")
    .upload(caminho, arquivo, {
      cacheControl: "3600",
      upsert: false
    });

  if (error) throw error;

  const { data: publica } = supabaseClient.storage
    .from("imagens-pratos")
    .getPublicUrl(data.path);

  return publica.publicUrl;
}

async function salvarPrato() {
  const nome = campo("nome").value.trim();
  const descricao = campo("descricao").value.trim();
  const precoTexto = campo("preco").value;
  const precoPromoTexto = campo("preco_promocional").value;
  const promocaoAtiva = campo("promocao_ativa").checked;
  const arquivo = campo("imagem").files[0];

  if (!nome) {
    alert("Informe o nome do prato.");
    return;
  }

  if (precoTexto !== "" &&
      (!Number.isFinite(Number(precoTexto)) || Number(precoTexto) < 0)) {
    alert("Informe um preço válido.");
    return;
  }

  if (precoPromoTexto !== "" &&
      (!Number.isFinite(Number(precoPromoTexto)) || Number(precoPromoTexto) <= 0)) {
    alert("Informe um preço promocional válido.");
    return;
  }

  if (promocaoAtiva &&
      (precoTexto === "" ||
       precoPromoTexto === "" ||
       Number(precoPromoTexto) >= Number(precoTexto))) {
    alert("Para ativar a promoção, informe um preço promocional menor que o preço normal.");
    return;
  }

  if (arquivo && !arquivo.type.startsWith("image/")) {
    alert("Escolha um arquivo de imagem válido.");
    return;
  }

  if (arquivo && arquivo.size > 5 * 1024 * 1024) {
    alert("A imagem deve ter no máximo 5 MB.");
    return;
  }

  campo("salvar").disabled = true;

  try {
    let imagem = imagemAtual;

    if (arquivo) {
      campo("salvar").textContent = "Enviando foto...";
      imagem = await enviarImagem(arquivo);
    }

    campo("salvar").textContent = "Salvando...";

    const dados = {
      nome,
      descricao,
      preco: precoTexto === "" ? null : Number(precoTexto),
      preco_promocional: precoPromoTexto === "" ? null : Number(precoPromoTexto),
      promocao_ativa: promocaoAtiva,
      imagem,
      ativo: true
    };

    let resultado;

    if (editando !== null) {
      delete dados.ativo;

      resultado = await supabaseClient
        .from("pratos")
        .update(dados)
        .eq("id", editando);
    } else {
      resultado = await supabaseClient
        .from("pratos")
        .insert(dados);
    }

    if (resultado.error) {
      throw resultado.error;
    }

    limpar();
    await carregarPratos();
    alert("Cardápio salvo com sucesso!");

  } catch (error) {
    alert("Erro ao salvar: " + error.message);
  } finally {
    campo("salvar").disabled = false;
    campo("salvar").textContent =
      editando !== null ? "Salvar alterações" : "Salvar prato";
  }
}

async function alterarStatus(prato) {
  const { error } = await supabaseClient
    .from("pratos")
    .update({ ativo: !prato.ativo })
    .eq("id", prato.id);

  if (error) {
    alert("Erro ao alterar: " + error.message);
    return;
  }

  await carregarPratos();
}

async function excluir(prato) {
  if (!confirm("Deseja excluir " + prato.nome + "?")) return;

  const { error } = await supabaseClient
    .from("pratos")
    .delete()
    .eq("id", prato.id);

  if (error) {
    alert("Erro ao excluir: " + error.message);
    return;
  }

  await carregarPratos();
}

async function abrirPainel() {
  campo("login").hidden = true;
  campo("painel").hidden = false;
  mensagem("");
  await carregarPratos();
  await carregarBebidas();
}

campo("entrar").onclick = async () => {
  const email = campo("email").value.trim();
  const senha = campo("senha").value;

  if (!email || !senha) {
    mensagem("Informe seu e-mail e sua senha.");
    return;
  }

  campo("entrar").disabled = true;
  mensagem("Verificando acesso...");

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: senha
  });

  campo("entrar").disabled = false;

  if (error) {
    mensagem("Não foi possível entrar. Confira o e-mail e a senha.");
    return;
  }

  await abrirPainel();
};

campo("salvar").onclick = salvarPrato;
campo("cancelar").onclick = limpar;

campo("sair").onclick = async () => {
  await supabaseClient.auth.signOut();
  campo("painel").hidden = true;
  campo("login").hidden = false;
  campo("senha").value = "";
  mensagem("Você saiu do painel.");
};

async function iniciar() {
  const { data } = await supabaseClient.auth.getSession();

  if (data.session) {
    await abrirPainel();
  }
}

iniciar();


// ===== GERENCIAMENTO DE BEBIDAS =====

let bebidas = [];
let bebidaEditando = null;
let bebidaImagemAtual = "";

async function carregarBebidas() {
  const area = campo("lista-bebidas");
  area.innerHTML = "<p>Carregando bebidas...</p>";

  const { data, error } = await supabaseClient
    .from("bebidas")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    area.innerHTML = "<p>Erro ao carregar bebidas.</p>";
    alert("Erro ao carregar bebidas: " + error.message);
    return;
  }

  bebidas = data || [];
  mostrarBebidas();
}

function mostrarBebidas() {
  const area = campo("lista-bebidas");
  area.innerHTML = "";

  if (!bebidas.length) {
    area.innerHTML = "<p>Nenhuma bebida cadastrada.</p>";
    return;
  }

  bebidas.forEach(bebida => {
    const item = document.createElement("article");
    item.className = "prato";

    item.innerHTML = `
      ${bebida.imagem ? `<img src="${escapar(bebida.imagem)}" alt="${escapar(bebida.nome)}">` : ""}
      <h3>${escapar(bebida.nome)}</h3>
      <p class="preco">${Number(bebida.preco).toLocaleString("pt-BR", {style:"currency",currency:"BRL"})}</p>
      <p>${bebida.ativo ? "Disponível" : "Indisponível"}</p>
      <button data-acao="editar">Editar</button>
      <button data-acao="status">${bebida.ativo ? "Desativar" : "Ativar"}</button>
      <button data-acao="excluir">Excluir</button>
    `;

    item.querySelector('[data-acao="editar"]').onclick =
      () => editarBebida(bebida.id);

    item.querySelector('[data-acao="status"]').onclick =
      () => alterarStatusBebida(bebida);

    item.querySelector('[data-acao="excluir"]').onclick =
      () => excluirBebida(bebida);

    area.appendChild(item);
  });
}

function limparBebida() {
  campo("bebida-nome").value = "";
  campo("bebida-preco").value = "";
  campo("bebida-imagem").value = "";
  campo("bebida-preview").src = "";
  campo("bebida-preview").hidden = true;

  bebidaImagemAtual = "";
  bebidaEditando = null;

  campo("bebida-salvar").textContent = "Salvar bebida";
  campo("bebida-cancelar").hidden = true;
}

function editarBebida(id) {
  const bebida = bebidas.find(item => item.id === id);
  if (!bebida) return;

  bebidaEditando = id;
  bebidaImagemAtual = bebida.imagem || "";

  campo("bebida-nome").value = bebida.nome;
  campo("bebida-preco").value = bebida.preco;
  campo("bebida-imagem").value = "";

  campo("bebida-preview").src = bebidaImagemAtual;
  campo("bebida-preview").hidden = !bebidaImagemAtual;

  campo("bebida-salvar").textContent = "Salvar alterações";
  campo("bebida-cancelar").hidden = false;

  window.scrollTo({top: 0, behavior: "smooth"});
}

campo("bebida-imagem").addEventListener("change", () => {
  const arquivo = campo("bebida-imagem").files[0];
  if (!arquivo) return;

  if (!arquivo.type.startsWith("image/")) {
    alert("Escolha uma imagem válida.");
    campo("bebida-imagem").value = "";
    return;
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    alert("A imagem deve ter no máximo 5 MB.");
    campo("bebida-imagem").value = "";
    return;
  }

  campo("bebida-preview").src = URL.createObjectURL(arquivo);
  campo("bebida-preview").hidden = false;
});

async function enviarImagemBebida(arquivo) {
  const nomeSeguro = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const caminho = "bebidas/" + Date.now() + "-" + nomeSeguro;

  const {data, error} = await supabaseClient.storage
    .from("imagens-pratos")
    .upload(caminho, arquivo, {
      cacheControl: "3600",
      upsert: false
    });

  if (error) throw error;

  const {data: publica} = supabaseClient.storage
    .from("imagens-pratos")
    .getPublicUrl(data.path);

  return publica.publicUrl;
}

async function salvarBebida() {
  const nome = campo("bebida-nome").value.trim();
  const precoTexto = campo("bebida-preco").value;
  const arquivo = campo("bebida-imagem").files[0];

  if (!nome) {
    alert("Informe o nome da bebida.");
    return;
  }

  if (precoTexto === "" ||
      !Number.isFinite(Number(precoTexto)) ||
      Number(precoTexto) < 0) {
    alert("Informe um preço válido.");
    return;
  }

  if (arquivo && (!arquivo.type.startsWith("image/") ||
      arquivo.size > 5 * 1024 * 1024)) {
    alert("Escolha uma imagem válida de até 5 MB.");
    return;
  }

  const botao = campo("bebida-salvar");
  botao.disabled = true;

  try {
    let imagem = bebidaImagemAtual;

    if (arquivo) {
      botao.textContent = "Enviando foto...";
      imagem = await enviarImagemBebida(arquivo);
    }

    botao.textContent = "Salvando...";

    const dados = {
      nome,
      preco: Number(precoTexto),
      imagem,
      ativo: true
    };

    let resultado;

    if (bebidaEditando !== null) {
      delete dados.ativo;

      resultado = await supabaseClient
        .from("bebidas")
        .update(dados)
        .eq("id", bebidaEditando);
    } else {
      resultado = await supabaseClient
        .from("bebidas")
        .insert(dados);
    }

    if (resultado.error) throw resultado.error;

    limparBebida();
    await carregarBebidas();
    alert("Bebida salva com sucesso!");

  } catch (error) {
    alert("Erro ao salvar bebida: " + error.message);
  } finally {
    botao.disabled = false;
    botao.textContent =
      bebidaEditando !== null ? "Salvar alterações" : "Salvar bebida";
  }
}

async function alterarStatusBebida(bebida) {
  const {error} = await supabaseClient
    .from("bebidas")
    .update({ativo: !bebida.ativo})
    .eq("id", bebida.id);

  if (error) {
    alert("Erro ao alterar bebida: " + error.message);
    return;
  }

  await carregarBebidas();
}

async function excluirBebida(bebida) {
  if (!confirm("Deseja excluir " + bebida.nome + "?")) return;

  const {error} = await supabaseClient
    .from("bebidas")
    .delete()
    .eq("id", bebida.id);

  if (error) {
    alert("Erro ao excluir bebida: " + error.message);
    return;
  }

  await carregarBebidas();
}

campo("bebida-salvar").onclick = salvarBebida;
campo("bebida-cancelar").onclick = limparBebida;
