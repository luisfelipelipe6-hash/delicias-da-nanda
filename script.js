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
.cart-open{display:block;position:static;width:100%;max-width:320px;margin:25px auto 0;background:#c6a15b;padding:16px 20px;border:0;border-radius:30px;font-weight:bold;cursor:pointer}
.cart-panel{display:none;position:fixed;z-index:9999;inset:0;margin:auto;background:#fffaf2;border:0;border-radius:0;padding:20px;max-height:100vh;overflow-y:auto;box-sizing:border-box}
.cart-panel #fechar{background:#35121f;color:#fffaf2;border:1px solid #c6a15b;border-radius:8px;padding:10px 18px;font-weight:bold;cursor:pointer}
.cart-panel h2{color:#35121f;margin:22px 0}
.cart-panel .cart-send{border-radius:8px;padding:17px;font-size:16px;font-weight:bold;cursor:pointer}
@media(min-width:600px){.cart-panel{inset:20px;max-width:520px;max-height:calc(100vh - 40px);border:2px solid #c6a15b;border-radius:14px;padding:24px}}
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
document.getElementById("area-meu-pedido").appendChild(botaoCarrinho);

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
<div id="dinheiro-troco" hidden>
  <label>Precisa de troco?</label>
  <select id="precisa-troco">
    <option value="Não">Não</option>
    <option value="Sim">Sim</option>
  </select>
  <div id="valor-troco" hidden>
    <label>Troco para quanto?</label>
    <input id="troco-para" type="number" min="0" step="0.01" placeholder="Ex.: 50,00">
  </div>
</div>
<div id="pix-dados" hidden>
  <p><strong>Chave PIX:</strong> 17997785147</p>
  <p><strong>Favorecida:</strong> Fernanda Eugenio dos Santos</p>
  <button type="button" id="copiar-chave-pix">Copiar chave PIX</button>
  <small id="pix-copia-status"></small>
</div>
<button class="cart-send">Enviar pedido pelo WhatsApp</button>`;
document.body.appendChild(painel);

const campoPagamento = painel.querySelector("#pagamento");
const areaDadosPix = painel.querySelector("#pix-dados");
const areaDinheiro = painel.querySelector("#dinheiro-troco");
const precisaTroco = painel.querySelector("#precisa-troco");
const areaValorTroco = painel.querySelector("#valor-troco");

campoPagamento.addEventListener("change", () => {
  const ehPix = campoPagamento.value === "Pix";
  const ehDinheiro = campoPagamento.value === "Dinheiro";
  areaDadosPix.hidden = !ehPix;
  areaDinheiro.hidden = !ehDinheiro;
});

precisaTroco.addEventListener("change", () => {
  areaValorTroco.hidden = precisaTroco.value !== "Sim";
});


painel.querySelector("#copiar-chave-pix").addEventListener("click", async () => {
  const chave = "17997785147";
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
              <strong>${item.tipo === "Combo" ? "🎁 COMBO" : (item.tipo === "bebida" || item.tipo === "Bebida" ? "🥤 BEBIDA" : "🍽️ PRATO")} — ${escapar(item.nome)}</strong><br>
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
    ? `Itens: ${formatarMoeda(total)}`
    : `Subtotal parcial dos itens: ${formatarMoeda(total)}`;

  painel.querySelector("#total").innerHTML =
    lista.length === 0
      ? "Total: R$ 0,00"
      : `${resumo}<br>Entrega: ${formatarMoeda(taxaEntrega)}<br><strong>Total: ${formatarMoeda(totalFinal)}${todosTemPreco ? "" : " (parcial)"}</strong>`;
}

function adicionarAoCarrinho(produto, tipo = "prato") {
  const id = tipo + "-" + String(produto.id);
  const preco = Number(produto.preco);
  const precoValido = produto.preco !== null &&
    produto.preco !== "" && Number.isFinite(preco);

  let precoFinal = precoValido ? preco : null;

  if (tipo === "prato" || tipo === "bebida") {
    const normal = produto.preco === null || produto.preco === ""
      ? null : Number(produto.preco);
    const promocional = produto.preco_promocional === null ||
      produto.preco_promocional === ""
      ? null : Number(produto.preco_promocional);

    const promocaoValida = produto.promocao_ativa === true &&
      Number.isFinite(normal) &&
      Number.isFinite(promocional) &&
      promocional > 0 && promocional < normal;

    precoFinal = promocaoValida ? promocional : normal;
    if (!Number.isFinite(precoFinal)) precoFinal = null;
  }

  if (!carrinho[id]) {
    carrinho[id] = {
      id,
      nome: produto.nome,
      tipo: tipo === "bebida" ? "Bebida" : "Prato",
      preco: precoFinal,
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

      const tituloLinha = document.createElement("div");
      tituloLinha.style.display = "flex";
      tituloLinha.style.alignItems = "center";
      tituloLinha.style.flexWrap = "wrap";
      tituloLinha.style.gap = "8px";
      tituloLinha.style.marginBottom = "8px";

      const nome = document.createElement("h3");
      nome.textContent = prato.nome || "Prato";
      nome.style.margin = "0";

      tituloLinha.appendChild(nome);

      if (promocaoValida) {
        const faixa = document.createElement("span");
        faixa.className = "promo-badge";
        faixa.textContent = "🔥 PROMOÇÃO";
        faixa.style.position = "static";
        faixa.style.display = "inline-block";
        faixa.style.fontSize = "11px";
        faixa.style.padding = "5px 8px";
        faixa.animate([
          { transform: "translateY(0) scale(1)", opacity: 1 },
          { transform: "translateY(-4px) scale(1.08)", opacity: 0.85 },
          { transform: "translateY(0) scale(1)", opacity: 1 }
        ], {
          duration: 900,
          iterations: Infinity,
          easing: "ease-in-out"
        });
        tituloLinha.appendChild(faixa);
      }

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
      botao.onclick = () => adicionarAoCarrinho(prato, "prato");

      info.append(tituloLinha, descricao, preco, botao);
      card.appendChild(info);
      lista.appendChild(card);
    });

  } catch (error) {
    console.error("Erro ao carregar cardápio:", error);
    lista.textContent =
      "Não foi possível carregar o cardápio. Tente novamente mais tarde.";
  }
}


async function carregarBebidas() {
  const area = document.getElementById("lista-bebidas");
  if (!area) return;
  area.innerHTML = "<p>Carregando bebidas...</p>";
  try {
    const {data,error} = await supabaseClient.from("bebidas")
      .select("id,nome,preco,preco_promocional,promocao_ativa,imagem,ativo")
      .eq("ativo",true).order("id",{ascending:true});
    if (error) throw error;
    area.innerHTML = "";
    if (!data || !data.length) {
      area.textContent = "Nenhuma bebida disponível no momento.";
      return;
    }
    data.forEach(bebida => {
      const card = document.createElement("article");
      card.className = "food-card";
      if (bebida.imagem) {
        const foto = document.createElement("img");
        foto.className = "prato-foto";
        foto.src = bebida.imagem;
        foto.alt = bebida.nome || "Bebida";
        foto.loading = "lazy";
        card.appendChild(foto);
      }
      const info = document.createElement("div");
      info.className = "food-info";
      const nome = document.createElement("h3");
      nome.textContent = bebida.nome || "Bebida";
      const preco = document.createElement("div");
      preco.className = "price";
      const normal = Number(bebida.preco);
      const promo = Number(bebida.preco_promocional);
      const valida = bebida.promocao_ativa === true &&
        Number.isFinite(normal) && Number.isFinite(promo) &&
        promo > 0 && promo < normal;
      if (valida) {
        const faixa = document.createElement("div");
        faixa.className = "promo-badge";
        faixa.textContent = "🔥 PROMOÇÃO";
        card.appendChild(faixa);
        preco.innerHTML = `<span class="price-old">${formatarMoeda(normal)}</span><span class="price-promo">${formatarMoeda(promo)}</span>`;
      } else {
        preco.textContent = formatarMoeda(bebida.preco);
      }
      const botao = document.createElement("button");
      botao.className = "add-cart";
      botao.textContent = "＋ Adicionar ao pedido";
      botao.onclick = () => adicionarAoCarrinho(bebida,"bebida");
      info.append(nome,preco,botao);
      card.appendChild(info);
      area.appendChild(card);
    });
  } catch(error) {
    console.error("Erro ao carregar bebidas:",error);
    area.textContent = "Não foi possível carregar as bebidas.";
  }
}

async function carregarCombosPublicos() {
  const area = document.getElementById("lista-combos-publico");
  if (!area) return;
  try {
    const [rCombos,rPratos,rBebidas] = await Promise.all([
      supabaseClient.from("promocoes_combinadas").select("*")
        .eq("ativo",true).eq("promocao_ativa",true).order("id",{ascending:true}),
      supabaseClient.from("pratos").select("id,nome,imagem,ativo").eq("ativo",true),
      supabaseClient.from("bebidas").select("id,nome,imagem,ativo").eq("ativo",true)
    ]);
    if (rCombos.error) throw rCombos.error;
    if (rPratos.error) throw rPratos.error;
    if (rBebidas.error) throw rBebidas.error;

    area.innerHTML = "";
    const pratosMap = new Map((rPratos.data || []).map(x => [String(x.id),x]));
    const bebidasMap = new Map((rBebidas.data || []).map(x => [String(x.id),x]));
    const combos = (rCombos.data || []).filter(c =>
      pratosMap.has(String(c.prato_id)) && bebidasMap.has(String(c.bebida_id))
    );

    if (!combos.length) {
      area.textContent = "Novos combos especiais em breve!";
      return;
    }

    combos.forEach(combo => {
      const prato = pratosMap.get(String(combo.prato_id));
      const bebida = bebidasMap.get(String(combo.bebida_id));
      const card = document.createElement("article");
      card.className = "food-card";

      if (!document.getElementById("estilo-promocao-combo")) {
        const estilo = document.createElement("style");
        estilo.id = "estilo-promocao-combo";
        estilo.textContent = `
          .combo-promo-badge {
            display: inline-block;
            background: #d62828;
            color: white;
            font-weight: bold;
            padding: 7px 12px;
            border-radius: 8px;
            margin-bottom: 10px;
            animation: pulsarCombo 1s infinite;
          }
          @keyframes pulsarCombo {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.08); }
          }
        `;
        document.head.appendChild(estilo);
      }

      if (combo.promocao_ativa === true) {
        const selo = document.createElement("span");
        selo.className = "combo-promo-badge";
        selo.textContent = "🔥 PROMOÇÃO";
        card.appendChild(selo);
      }

      const fotos = document.createElement("div");
      fotos.style.display = "grid";
      fotos.style.gridTemplateColumns =
        prato.imagem && bebida.imagem ? "1fr 1fr" : "1fr";
      fotos.style.gap = "6px";
      fotos.style.marginBottom = "12px";

      [
        { src: prato.imagem, alt: prato.nome },
        { src: bebida.imagem, alt: bebida.nome }
      ].forEach(dado => {
        if (!dado.src) return;
        const img = document.createElement("img");
        img.src = dado.src;
        img.alt = dado.alt || "Foto do combo";
        img.loading = "lazy";
        img.style.width = "100%";
        img.style.height = "180px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "12px";
        fotos.appendChild(img);
      });

      if (fotos.children.length) card.appendChild(fotos);

      const info = document.createElement("div");
      info.className = "food-info";
      const nome = document.createElement("h3");
      nome.textContent = "🎁 " + (combo.nome || "Combo especial");
      const descricao = document.createElement("p");
      descricao.textContent = prato.nome + " + " + bebida.nome;
      const preco = document.createElement("div");
      preco.className = "price";
      preco.textContent = formatarMoeda(combo.preco_promocional);
      const botao = document.createElement("button");
      botao.className = "add-cart";
      botao.textContent = "＋ Adicionar combo ao pedido";
      botao.onclick = () => {
        const id = "combo-" + combo.id;
        if (!carrinho[id]) {
          carrinho[id] = {
            id,
            nome: (combo.nome || "Combo especial") + ": " + prato.nome + " + " + bebida.nome,
            tipo: "Combo",
            preco: Number(combo.preco_promocional),
            quantidade: 0
          };
        }
        carrinho[id].quantidade++;
        atualizar();
        painel.style.display = "block";
      };
      info.append(nome,descricao,preco,botao);
      card.appendChild(info);
      area.appendChild(card);
    });
  } catch(error) {
    console.error("Erro ao carregar combos:",error);
    area.textContent = "Não foi possível carregar os combos.";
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
    alert("Adicione um prato ou uma bebida primeiro.");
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


  let msg = "*🍽️ DELÍCIAS DA NANDA*\n";
  msg += "_Sabor, carinho e qualidade em cada pedido!_\n\n";
  msg += "━━━━━━━━━━━━━━━━━━\n\n";
  msg += "📋 *RESUMO DO SEU PEDIDO*\n\n";

  lista.forEach(item => {
    msg += `• *${item.nome}* (${item.tipo || "Prato"})\n`;
    msg += `  Quantidade: ${item.quantidade} unidade(s)\n`;

    if (item.preco !== null) {
      msg += `  Valor unitário: ${formatarMoeda(item.preco)}\n`;
      msg += `  Total: ${formatarMoeda(item.preco * item.quantidade)}\n\n`;
    } else {
      msg += "  (preço a consultar)\n\n";
    }
  });

  const todosTemPreco = lista.every(item => item.preco !== null);
  const total = lista.reduce(
    (s, item) => s + (item.preco === null ? 0 : item.preco * item.quantidade),
    0
  );
  const taxaEntrega = tipo === "Delivery" ? 5 : 0;
  const valorTotal = total + taxaEntrega;

  msg += "━━━━━━━━━━━━━━━━━━\n\n";
  msg += "💰 *RESUMO FINANCEIRO*\n\n";
  msg += `Subtotal: ${formatarMoeda(total)}\n`;
  msg += `Taxa de entrega: ${formatarMoeda(taxaEntrega)}\n\n`;

  msg += todosTemPreco
    ? `*TOTAL DO PEDIDO: ${formatarMoeda(valorTotal)}*\n\n`
    : `*TOTAL PARCIAL: ${formatarMoeda(valorTotal)}* (há preços a consultar)\n\n`;

  msg += "━━━━━━━━━━━━━━━━━━\n\n";
  msg += "💳 *INFORMAÇÕES DE PAGAMENTO*\n\n";
  msg += `Modalidade: ${tipo}\n`;
  msg += `Pagamento: ${pagamento}\n`;

  if (pagamento === "Dinheiro" && precisaTroco.value === "Sim") {
    const valorTroco = Number(painel.querySelector("#troco-para").value);

    if (!valorTroco || valorTroco <= 0) {
      alert("Informe para quanto precisa de troco.");
      return;
    }

    if (todosTemPreco && valorTroco < valorTotal) {
      alert("O valor informado para troco precisa ser igual ou maior que o total do pedido.");
      return;
    }

    msg += `Valor recebido: ${formatarMoeda(valorTroco)}\n`;

    if (todosTemPreco) {
      const troco = Math.round((valorTroco - valorTotal) * 100) / 100;
      msg += `*Troco: ${formatarMoeda(troco)}*\n`;
    } else {
      msg += "Troco: será calculado após a confirmação dos preços.\n";
    }
  } else if (pagamento === "Dinheiro") {
    msg += "Troco: Não precisa.\n";
  }

  msg += "\n━━━━━━━━━━━━━━━━━━\n\n";

  if (tipo === "Delivery") {
    msg += "📍 *ENDEREÇO DE ENTREGA*\n\n";
    msg += `${endereco}\n\n`;
    msg += "━━━━━━━━━━━━━━━━━━\n\n";
  }

  msg += "❤️ *MUITO OBRIGADO PELA PREFERÊNCIA!*\n\n";
  msg += "Seu pedido é muito especial para nós. Agradecemos por escolher a Delícias da Nanda!\n\n";
  msg += "Será um prazer atender você novamente. 🥰\n\n";
  msg += "_Delícias da Nanda — Feito com carinho para você!_";

  const urlWhatsApp =
    "https://wa.me/5517992765498?text=" + encodeURIComponent(msg);

  window.open(urlWhatsApp, "_blank");
};

painel.querySelector("#tipo").addEventListener("change", atualizar);
atualizar();
carregarCardapio();
carregarBebidas();
carregarCombosPublicos();
