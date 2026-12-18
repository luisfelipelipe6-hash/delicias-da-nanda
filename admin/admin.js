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
  if (typeof preencherOpcoesCombo === "function") preencherOpcoesCombo();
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
  await carregarCombos();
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


// ===== VISUALIZAR SENHA =====
campo("mostrar-senha").onclick = () => {
  const senha = campo("senha");
  const mostrar = senha.type === "password";
  senha.type = mostrar ? "text" : "password";
  campo("mostrar-senha").textContent = mostrar ? "🙈" : "👁️";
  campo("mostrar-senha").setAttribute(
    "aria-label", mostrar ? "Ocultar senha" : "Mostrar senha"
  );
};

// ===== RECUPERAR SENHA =====
campo("esqueci-senha").onclick = async () => {
  const email = campo("email").value.trim();

  if (!email) {
    mensagem("Digite seu e-mail para receber o link de recuperação.");
    campo("email").focus();
    return;
  }

  const botao = campo("esqueci-senha");
  botao.disabled = true;
  mensagem("Enviando e-mail de recuperação...");

  try {
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: "https://delicias-da-nanda-1s2.pages.dev/admin/"
    });

    if (error) throw error;

    mensagem("Se o e-mail estiver cadastrado, você receberá o link de recuperação. Confira também o spam.");
  } catch (error) {
    mensagem("Erro ao solicitar recuperação: " + error.message);
  } finally {
    botao.disabled = false;
  }
};

// ===== CADASTRAR NOVA SENHA =====
let recuperandoSenha = false;

supabaseClient.auth.onAuthStateChange((evento) => {
  if (evento === "PASSWORD_RECOVERY") {
    recuperandoSenha = true;
    campo("painel").hidden = true;
    campo("login").hidden = false;
    campo("recuperacao-senha").hidden = false;
    mensagem("Digite sua nova senha.");
  }
});

campo("salvar-nova-senha").onclick = async () => {
  const novaSenha = campo("nova-senha").value;

  if (novaSenha.length < 6) {
    mensagem("A nova senha deve ter pelo menos 6 caracteres.");
    return;
  }

  const botao = campo("salvar-nova-senha");
  botao.disabled = true;

  try {
    const { error } = await supabaseClient.auth.updateUser({
      password: novaSenha
    });

    if (error) throw error;

    campo("nova-senha").value = "";
    campo("recuperacao-senha").hidden = true;
    mensagem("Senha alterada com sucesso!");
    await abrirPainel();

  } catch (error) {
    mensagem("Erro ao alterar senha: " + error.message);
  } finally {
    botao.disabled = false;
  }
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

  if (data.session && !recuperandoSenha) {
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
  if (typeof preencherOpcoesCombo === "function") preencherOpcoesCombo();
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
      ${bebida.promocao_ativa && Number(bebida.preco_promocional) > 0 && Number(bebida.preco_promocional) < Number(bebida.preco)
        ? `<p>🔥 PROMOÇÃO: ${Number(bebida.preco_promocional).toLocaleString("pt-BR", {style:"currency",currency:"BRL"})}</p>` : ""}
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
  campo("bebida-preco-promocional").value = "";
  campo("bebida-promocao-ativa").checked = false;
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
  campo("bebida-preco-promocional").value = bebida.preco_promocional ?? "";
  campo("bebida-promocao-ativa").checked = bebida.promocao_ativa === true;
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
  const promoTexto = campo("bebida-preco-promocional").value;
  const promoAtiva = campo("bebida-promocao-ativa").checked;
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

  if (promoAtiva && (!promoTexto || !Number.isFinite(Number(promoTexto)) ||
      Number(promoTexto) <= 0 || Number(promoTexto) >= Number(precoTexto))) {
    alert("O preço promocional deve ser maior que zero e menor que o preço normal.");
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
      preco_promocional: promoTexto ? Number(promoTexto) : null,
      promocao_ativa: promoAtiva,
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


// ===== PROMOÇÕES COMBINADAS =====
let combos = [];
let comboEditando = null;

async function carregarCombos() {
  const area = campo("lista-combos");
  if (!area) return;
  area.textContent = "Carregando combos...";
  const { data, error } = await supabaseClient
    .from("promocoes_combinadas")
    .select("*")
    .order("id", {ascending:true});

  if (error) {
    area.textContent = "Erro ao carregar combos.";
    console.error(error);
    return;
  }
  combos = data || [];
  mostrarCombos();
  preencherOpcoesCombo();
}

function preencherOpcoesCombo() {
  const pratoSelect = campo("combo-prato");
  const bebidaSelect = campo("combo-bebida");
  if (!pratoSelect || !bebidaSelect) return;

  pratoSelect.innerHTML = '<option value="">Selecione o prato</option>';
  bebidaSelect.innerHTML = '<option value="">Selecione a bebida</option>';

  pratos.filter(p => p.ativo).forEach(p => {
    const op = document.createElement("option");
    op.value = p.id;
    op.textContent = p.nome;
    pratoSelect.appendChild(op);
  });

  bebidas.filter(b => b.ativo).forEach(b => {
    const op = document.createElement("option");
    op.value = b.id;
    op.textContent = b.nome;
    bebidaSelect.appendChild(op);
  });
}

function mostrarCombos() {
  const area = campo("lista-combos");
  if (!area) return;
  area.innerHTML = "";
  if (!combos.length) {
    area.textContent = "Nenhum combo cadastrado.";
    return;
  }

  combos.forEach(combo => {
    const prato = pratos.find(p => String(p.id) === String(combo.prato_id));
    const bebida = bebidas.find(b => String(b.id) === String(combo.bebida_id));
    const item = document.createElement("article");
    item.className = "prato";
    const nomePrato = prato ? prato.nome : "Prato removido";
    const nomeBebida = bebida ? bebida.nome : "Bebida removida";
    item.innerHTML = `
      <h3>${escapar(combo.nome)}</h3>
      <p>${escapar(nomePrato)} + ${escapar(nomeBebida)}</p>
      <p class="preco">${Number(combo.preco_promocional).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</p>
      <p>${combo.promocao_ativa === true && combo.ativo === true ? "Promoção ativa" : "Promoção inativa"}</p>
      <button data-editar>Editar</button>
      <button data-status>${combo.promocao_ativa === true ? "Desativar promoção" : "Ativar promoção"}</button>
      <button data-excluir>Excluir</button>`;
    item.querySelector("[data-editar]").onclick = () => editarCombo(combo);
    item.querySelector("[data-status]").onclick = () => alterarStatusCombo(combo);
    item.querySelector("[data-excluir]").onclick = () => excluirCombo(combo);
    area.appendChild(item);
  });
}

function limparCombo() {
  campo("combo-nome").value = "";
  campo("combo-prato").value = "";
  campo("combo-bebida").value = "";
  campo("combo-preco").value = "";
  campo("combo-ativo").checked = true;
  comboEditando = null;
  campo("combo-salvar").textContent = "Salvar combo";
  campo("combo-cancelar").hidden = true;
}

function editarCombo(combo) {
  comboEditando = combo.id;
  campo("combo-nome").value = combo.nome || "";
  campo("combo-prato").value = combo.prato_id;
  campo("combo-bebida").value = combo.bebida_id;
  campo("combo-preco").value = combo.preco_promocional;
  campo("combo-ativo").checked = combo.promocao_ativa === true;
  campo("combo-salvar").textContent = "Salvar alterações";
  campo("combo-cancelar").hidden = false;
  campo("combo-nome").scrollIntoView({behavior:"smooth",block:"center"});
}

async function salvarCombo() {
  const nome = campo("combo-nome").value.trim() || "Combo especial";
  const prato_id = campo("combo-prato").value;
  const bebida_id = campo("combo-bebida").value;
  const preco = Number(campo("combo-preco").value);

  if (!prato_id || !bebida_id || !Number.isFinite(preco) || preco <= 0) {
    alert("Escolha um prato, uma bebida e informe um preço válido.");
    return;
  }

  const dados = {
    nome,
    prato_id: Number(prato_id),
    bebida_id: Number(bebida_id),
    preco_promocional: preco,
    promocao_ativa: campo("combo-ativo").checked,
    ativo: campo("combo-ativo").checked
  };

  const botao = campo("combo-salvar");
  botao.disabled = true;
  try {
    const resultado = comboEditando !== null
      ? await supabaseClient.from("promocoes_combinadas").update(dados).eq("id", comboEditando)
      : await supabaseClient.from("promocoes_combinadas").insert(dados);

    if (resultado.error) throw resultado.error;
    limparCombo();
    await carregarCombos();
    alert("Combo salvo com sucesso!");
  } catch (error) {
    alert("Erro ao salvar combo: " + error.message);
  } finally {
    botao.disabled = false;
    botao.textContent = comboEditando !== null ? "Salvar alterações" : "Salvar combo";
  }
}

async function alterarStatusCombo(combo) {
  const novoStatus = combo.promocao_ativa !== true;
  const {error} = await supabaseClient
    .from("promocoes_combinadas")
    .update({ativo:novoStatus,promocao_ativa:novoStatus})
    .eq("id",combo.id);
  if (error) return alert("Erro: " + error.message);
  await carregarCombos();
}

async function excluirCombo(combo) {
  if (!confirm("Excluir o combo " + combo.nome + "?")) return;
  const {error} = await supabaseClient
    .from("promocoes_combinadas")
    .delete()
    .eq("id",combo.id);
  if (error) return alert("Erro: " + error.message);
  await carregarCombos();
}

campo("combo-salvar").onclick = salvarCombo;
campo("combo-cancelar").onclick = limparCombo;
