const carrinho = {};

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const css = document.createElement("style");
css.textContent = `
.add-cart{width:100%;padding:13px;margin-top:12px;background:#35121f;color:white;border:1px solid #c6a15b;font-weight:bold;cursor:pointer}
.cart-open{position:fixed;bottom:20px;left:15px;z-index:9;background:#c6a15b;padding:15px 20px;border:0;border-radius:30px;font-weight:bold}
.cart-panel{display:none;position:fixed;z-index:10;bottom:75px;left:12px;right:12px;max-width:480px;margin:auto;background:#fffaf2;border:2px solid #c6a15b;border-radius:12px;padding:20px;max-height:75vh;overflow:auto}
.cart-line{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #ddd}
.cart-line button{background:#35121f;color:white;border:0;padding:8px}
.cart-panel label{display:block;margin-top:12px}
.cart-panel input,.cart-panel select{width:100%;padding:12px;margin-top:6px}
.cart-send{width:100%;padding:15px;margin-top:18px;background:#218c55;color:white;border:0;font-weight:bold}
.prato-foto{width:100%;height:190px;object-fit:cover;display:block}
`;
document.head.appendChild(css);

const botaoCarrinho = document.createElement("button");
botaoCarrinho.className = "cart-open";
botaoCarrinho.textContent = "Meu pedido (0)";
document.body.appendChild(botaoCarrinho);

const painel = document.createElement("div");
painel.className = "cart-panel";
painel.innerHTML = `
<button id="fechar">Fechar ×</button>
<h2>Seu pedido</h2>
<div id="itens"></div>
<label>Recebimento</label>
<select id="tipo">
<option>Delivery</option>
<option>Retirada no local</option>
</select>
<label>Endereço para entrega</label>
<input id="endereco" placeholder="Seu endereço">
<p>Valores confirmados pelo WhatsApp.</p>
<button class="cart-send">Enviar pedido pelo WhatsApp</button>`;
document.body.appendChild(painel);

function atualizar() {
  const lista = Object.entries(carrinho);
  const total = lista.reduce((s, [n, q]) => s + q, 0);

  botaoCarrinho.textContent = `Meu pedido (${total})`;

  painel.querySelector("#itens").innerHTML = lista.length
    ? lista.map(([n, q]) =>
      `<div class="cart-line">
        <span>${escapar(n)} × ${q}</span>
        <span>
          <button data-op="menos" data-n="${encodeURIComponent(n)}">−</button>
          <button data-op="mais" data-n="${encodeURIComponent(n)}">+</button>
        </span>
      </div>`
    ).join("")
    : "Seu pedido está vazio.";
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

function adicionarAoCarrinho(nome) {
  carrinho[nome] = (carrinho[nome] || 0) + 1;
  atualizar();
  painel.style.display = "block";
}

async function carregarCardapio() {
  const lista = document.getElementById("lista-pratos");

  try {
    const { data, error } = await supabaseClient
      .from("pratos")
      .select("id,nome,descricao,preco,imagem,ativo")
      .eq("ativo", true)
      .order("id", { ascending: true });

    if (error) throw error;

    lista.innerHTML = "";

    if (!data || data.length === 0) {
      lista.textContent = "Nenhum prato disponível no momento.";
      return;
    }

    data.forEach(prato => {
      const card = document.createElement("article");
      card.className = "food-card";

      const info = document.createElement("div");
      info.className = "food-info";

      if (prato.imagem) {
        const foto = document.createElement("img");
        foto.className = "prato-foto";
        foto.src = prato.imagem;
        foto.alt = prato.nome || "Prato";
        foto.loading = "lazy";
        card.appendChild(foto);
      }

      const nome = document.createElement("h3");
      nome.textContent = prato.nome || "Prato";

      const descricao = document.createElement("p");
      descricao.textContent = prato.descricao || "";

      const preco = document.createElement("div");
      preco.className = "price";
      preco.textContent = prato.preco !== null
        ? Number(prato.preco).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
          })
        : "Preço a consultar";

      const botao = document.createElement("button");
      botao.className = "add-cart";
      botao.textContent = "＋ Adicionar ao pedido";
      botao.onclick = () => adicionarAoCarrinho(prato.nome);

      info.append(nome, descricao, preco, botao);
      card.appendChild(info);
      lista.appendChild(card);
    });

  } catch (error) {
    console.error("Erro ao carregar cardápio:", error);
    lista.textContent =
      "Não foi possível carregar o cardápio. Tente novamente mais tarde.";
  }
}

botaoCarrinho.onclick = () => {
  painel.style.display =
    painel.style.display === "block" ? "none" : "block";
};

painel.querySelector("#fechar").onclick = () => {
  painel.style.display = "none";
};

painel.querySelector("#itens").onclick = e => {
  const b = e.target.closest("button[data-op]");
  if (!b) return;

  const n = decodeURIComponent(b.dataset.n);

  carrinho[n] += b.dataset.op === "mais" ? 1 : -1;

  if (carrinho[n] <= 0) delete carrinho[n];

  atualizar();
};

painel.querySelector(".cart-send").onclick = () => {
  const lista = Object.entries(carrinho);

  if (!lista.length) {
    alert("Adicione um prato primeiro.");
    return;
  }

  const tipo = painel.querySelector("#tipo").value;
  const endereco = painel.querySelector("#endereco").value.trim();

  if (tipo === "Delivery" && !endereco) {
    alert("Informe o endereço.");
    return;
  }

  let msg = "Olá! Meu pedido na Delícias da Nanda:\n";

  lista.forEach(([n, q]) => {
    msg += `- ${n}: ${q} unidade(s)\n`;
  });

  msg += `\nRecebimento: ${tipo}`;

  if (tipo === "Delivery") {
    msg += `\nEndereço: ${endereco}`;
  }

  msg += "\nPor favor, confirme os valores.";

  window.open(
    "https://wa.me/5517992765498?text=" + encodeURIComponent(msg),
    "_blank"
  );
};

atualizar();
carregarCardapio();
