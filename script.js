const carrinho = {};

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const formatarMoeda = valor =>
  Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

const css = document.createElement("style");
css.textContent = `
.add-cart{width:100%;padding:13px;margin-top:12px;background:#35121f;color:white;border:1px solid #c6a15b;font-weight:bold;cursor:pointer}
.cart-open{position:fixed;bottom:20px;left:15px;z-index:9;background:#c6a15b;padding:15px 20px;border:0;border-radius:30px;font-weight:bold}
.cart-panel{display:none;position:fixed;z-index:10;bottom:75px;left:12px;right:12px;max-width:480px;margin:auto;background:#fffaf2;border:2px solid #c6a15b;border-radius:12px;padding:20px;max-height:75vh;overflow:auto}
.cart-line{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-bottom:1px solid #ddd}
.cart-line button{background:#35121f;color:white;border:0;padding:8px 12px;border-radius:5px}
.cart-panel label{display:block;margin-top:12px}
.cart-panel input,.cart-panel select{width:100%;padding:12px;margin-top:6px;box-sizing:border-box}
.cart-send{width:100%;padding:15px;margin-top:18px;background:#218c55;color:white;border:0;font-weight:bold}
.cart-total{font-size:20px;font-weight:bold;text-align:right;margin-top:18px;padding-top:12px;border-top:2px solid #c6a15b}
.prato-foto{width:100%;height:190px;object-fit:cover;display:block}
.food-card{position:relative}
.promo-badge{position:absolute;top:10px;left:10px;background:#d62828;color:white;padding:9px 13px;border-radius:6px;font-weight:bold;z-index:2;box-shadow:0 2px 8px #0004}
.price-promo{color:#d62828;font-size:1.35em;font-weight:800}
.price-old{color:#777;text-decoration:line-through;font-size:.9em;margin-right:8px}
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
<div id="total" class="cart-total">Total: R$ 0,00</div>
<label>Recebimento</label>
<select id="tipo">
<option>Delivery</option>
<option>Retirada no local</option>
</select>
<label>Endereço para entrega</label>
<input id="endereco" placeholder="Seu endereço">
<label>Forma de pagamento</label>
<select id="pagamento">
<option value="">Escolha como vai pagar</option>
<option>Pix</option>
<option>Cartão de crédito</option>
<option>Cartão de débito</option>
<option>Dinheiro</option>
</select>
<div id="pix-dados" hidden>
  <p><strong>Chave PIX:</strong> 17997753877</p>
  <p><strong>Favorecida:</strong> Fernanda Eugenio dos Santos</p>
  <button type="button" id="copiar-chave-pix">Copiar chave PIX</button>
  <small id="pix-copia-status"></small>
</div>
<div id="pix-comprovante-area" hidden>
<label for="comprovante-pix">Comprovante do PIX</label>
<input id="comprovante-pix" type="file" accept="image/*,.pdf">
<small>Envie uma foto ou PDF de até 5 MB.</small>
</div>
<button class="cart-send">Enviar pedido pelo WhatsApp</button>`;
document.body.appendChild(painel);

const campoPagamento = painel.querySelector("#pagamento");
const areaComprovante = painel.querySelector("#pix-comprovante-area");
const areaDadosPix = painel.querySelector("#pix-dados");

campoPagamento.addEventListener("change", () => {
  const ehPix = campoPagamento.value === "Pix";
  areaDadosPix.hidden = (ehPix === false);
  areaComprovante.hidden = (ehPix === false);
  if (ehPix === false) {
    painel.querySelector("#comprovante-pix").value = "";
  }
});


painel.querySelector("#copiar-chave-pix").addEventListener("click", async () => {
  const chave = "17997753877";
  const status = painel.querySelector("#pix-copia-status");

  try {
    await navigator.clipboard.writeText(chave);
    status.textContent = "Chave PIX copiada!";
  } catch (erro) {
    const campo = document.createElement("textarea");
    campo.value = chave;
    document.body.appendChild(campo);
    campo.select();
    const copiou = document.execCommand("copy");
    campo.remove();
    status.textContent = copiou ? "Chave PIX copiada!" : "Copie a chave: " + chave;
  }
});

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, letra => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[letra]));
}

function atualizar() {
  const lista = Object.values(carrinho);
  const quantidade = lista.reduce((s, item) => s + item.quantidade, 0);

  botaoCarrinho.textContent = `Meu pedido (${quantidade})`;

  const itens = painel.querySelector("#itens");

  itens.innerHTML = lista.length
    ? lista.map(item => {
        const subtotal = item.preco === null
          ? "A consultar"
          : formatarMoeda(item.preco * item.quantidade);

        const precoUnitario = item.preco === null
          ? "Preço a consultar"
          : formatarMoeda(item.preco);

        return `
          <div class="cart-line">
            <div>
              <strong>${escapar(item.nome)}</strong><br>
              <small>${precoUnitario} × ${item.quantidade}</small><br>
              <strong>Subtotal: ${subtotal}</strong>
            </div>
            <div>
              <button data-op="menos" data-id="${item.id}">−</button>
              <button data-op="mais" data-id="${item.id}">+</button>
            </div>
          </div>`;
      }).join("")
    : "Seu pedido está vazio.";

  const todosTemPreco = lista.every(item => item.preco !== null);
  const total = lista.reduce(
    (s, item) => s + (item.preco === null ? 0 : item.preco * item.quantidade),
    0
  );

  const taxaEntrega = painel.querySelector("#tipo").value === "Delivery" ? 5 : 0;
  const totalFinal = total + taxaEntrega;
  const resumo = todosTemPreco
    ? `Pratos: ${formatarMoeda(total)}`
    : `Subtotal parcial dos pratos: ${formatarMoeda(total)}`;

  painel.querySelector("#total").innerHTML =
    lista.length === 0
      ? "Total: R$ 0,00"
      : `${resumo}<br>Entrega: ${formatarMoeda(taxaEntrega)}<br><strong>Total: ${formatarMoeda(totalFinal)}${todosTemPreco ? "" : " (parcial)"}</strong>`;
}

function adicionarAoCarrinho(prato) {
  const id = String(prato.id);
  const precoNormal = prato.preco === null || prato.preco === ""
    ? null
    : Number(prato.preco);

  const precoPromo = prato.preco_promocional === null || prato.preco_promocional === ""
    ? null
    : Number(prato.preco_promocional);

  const promocaoValida = prato.promocao_ativa === true &&
    Number.isFinite(precoNormal) &&
    Number.isFinite(precoPromo) &&
    precoPromo > 0 &&
    precoPromo < precoNormal;

  const preco = promocaoValida ? precoPromo : precoNormal;

  if (!carrinho[id]) {
    carrinho[id] = {
      id,
      nome: prato.nome,
      preco: Number.isFinite(preco) ? preco : null,
      quantidade: 0
    };
  }

  carrinho[id].quantidade++;
  atualizar();
  painel.style.display = "block";
}

async function carregarCardapio() {
  const lista = document.getElementById("lista-pratos");

  try {
    const { data, error } = await supabaseClient
      .from("pratos")
      .select("id,nome,descricao,preco,preco_promocional,promocao_ativa,imagem,ativo")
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

      const precoNormal = prato.preco === null || prato.preco === ""
        ? null
        : Number(prato.preco);

      const precoPromo = prato.preco_promocional === null || prato.preco_promocional === ""
        ? null
        : Number(prato.preco_promocional);

      const promocaoValida = prato.promocao_ativa === true &&
        Number.isFinite(precoNormal) &&
        Number.isFinite(precoPromo) &&
        precoPromo > 0 &&
        precoPromo < precoNormal;

      if (prato.imagem) {
        const foto = document.createElement("img");
        foto.className = "prato-foto";
        foto.src = prato.imagem;
        foto.alt = prato.nome || "Prato";
        foto.loading = "lazy";
        card.appendChild(foto);
      }

      if (promocaoValida) {
        const faixa = document.createElement("div");
        faixa.className = "promo-badge";
        faixa.textContent = "🔥 PROMOÇÃO";
        card.appendChild(faixa);
      }

      const nome = document.createElement("h3");
      nome.textContent = prato.nome || "Prato";

      const descricao = document.createElement("p");
      descricao.textContent = prato.descricao || "";

      const preco = document.createElement("div");
      preco.className = "price";
      if (promocaoValida) {
        preco.innerHTML =
          `<span class="price-old">${formatarMoeda(precoNormal)}</span>` +
          `<span class="price-promo">${formatarMoeda(precoPromo)}</span>`;
      } else {
        preco.textContent =
          prato.preco !== null && prato.preco !== ""
            ? formatarMoeda(prato.preco)
            : "Preço a consultar";
      }

      const botao = document.createElement("button");
      botao.className = "add-cart";
      botao.textContent = "＋ Adicionar ao pedido";
      botao.onclick = () => adicionarAoCarrinho(prato);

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
  const botao = e.target.closest("button[data-op]");
  if (!botao) return;

  const id = botao.dataset.id;
  if (!carrinho[id]) return;

  carrinho[id].quantidade += botao.dataset.op === "mais" ? 1 : -1;

  if (carrinho[id].quantidade <= 0) {
    delete carrinho[id];
  }

  atualizar();
};

painel.querySelector(".cart-send").onclick = async () => {
  const lista = Object.values(carrinho);

  if (!lista.length) {
    alert("Adicione um prato primeiro.");
    return;
  }

  const tipo = painel.querySelector("#tipo").value;
  const endereco = painel.querySelector("#endereco").value.trim();
  const pagamento = painel.querySelector("#pagamento").value;

  if (!pagamento) {
    alert("Escolha uma forma de pagamento.");
    return;
  }

  if (tipo === "Delivery" && !endereco) {
    alert("Informe o endereço.");
    return;
  }

  let janelaWhatsApp = null;
  let caminhoComprovante = "";
  let falhaUploadComprovante = false;

  if (pagamento === "Pix") {
    const arquivoPix = painel.querySelector("#comprovante-pix").files[0];

    if (arquivoPix === undefined) {
      alert("Anexe o comprovante do PIX.");
      return;
    }

    if (arquivoPix.size > 5 * 1024 * 1024) {
      alert("O comprovante deve ter no máximo 5 MB.");
      return;
    }

    if (arquivoPix.type.startsWith("image/") === false &&
        arquivoPix.type !== "application/pdf") {
      alert("Envie uma imagem ou um arquivo PDF.");
      return;
    }

    janelaWhatsApp = window.open("about:blank", "_blank");

    if (janelaWhatsApp === null) {
      alert("Permita a abertura de novas janelas para enviar o pedido.");
      return;
    }

    const nomeSeguro = arquivoPix.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const caminho = Date.now() + "-" + nomeSeguro;

    try {
      const { data, error } = await supabaseClient.storage
        .from("comprovantes-pix")
        .upload(caminho, arquivoPix, {
          cacheControl: "3600",
          upsert: false,
          contentType: arquivoPix.type
        });

      if (error) throw error;
      caminhoComprovante = data.path;

    } catch (erro) {
      console.error("Erro ao enviar comprovante PIX:", erro);
      falhaUploadComprovante = true;
      alert("Não foi possível armazenar o comprovante. O pedido será enviado mesmo assim. Anexe o comprovante diretamente na conversa do WhatsApp.");
    }
  }

  let msg = "Olá! Meu pedido na Delícias da Nanda:\n\n";

  lista.forEach(item => {
    msg += `- ${item.nome}: ${item.quantidade} unidade(s)`;

    if (item.preco !== null) {
      msg += ` × ${formatarMoeda(item.preco)} = ${formatarMoeda(item.preco * item.quantidade)}`;
    } else {
      msg += " (preço a consultar)";
    }

    msg += "\n";
  });

  const todosTemPreco = lista.every(item => item.preco !== null);
  const total = lista.reduce(
    (s, item) => s + (item.preco === null ? 0 : item.preco * item.quantidade),
    0
  );

  msg += `\n\nSubtotal dos pratos: ${formatarMoeda(total)}`;

  const taxaEntrega = tipo === "Delivery" ? 5 : 0;
  msg += `\nTaxa de entrega: ${formatarMoeda(taxaEntrega)}`;
  msg += todosTemPreco
    ? `\nTOTAL: ${formatarMoeda(total + taxaEntrega)}`
    : `\nTOTAL PARCIAL: ${formatarMoeda(total + taxaEntrega)} (há preços a consultar)`;

  msg += `\n\nRecebimento: ${tipo}`;
  msg += `\nForma de pagamento: ${pagamento}`;

  if (tipo === "Delivery") {
    msg += `\nEndereço: ${endereco}`;
  }

  msg += "\n\nPor favor, confirme meu pedido.";

  if (caminhoComprovante) {
    msg += `\nComprovante PIX armazenado: ${caminhoComprovante}`;
  }
  if (falhaUploadComprovante) {
    msg += "\nO comprovante PIX será enviado diretamente pelo WhatsApp.";
  }

  const urlWhatsApp =
    "https://wa.me/5517992765498?text=" + encodeURIComponent(msg);

  if (janelaWhatsApp !== null) {
    janelaWhatsApp.location.href = urlWhatsApp;
  } else {
    window.open(urlWhatsApp, "_blank");
  }
};

painel.querySelector("#tipo").addEventListener("change", atualizar);
atualizar();
carregarCardapio();
