const carrinho = {};
const css = document.createElement("style");
css.textContent = `
.add-cart{width:100%;padding:13px;margin-top:12px;background:#35121f;color:white;border:1px solid #c6a15b;font-weight:bold}
.cart-open{position:fixed;bottom:20px;left:15px;z-index:9;background:#c6a15b;padding:15px 20px;border:0;border-radius:30px;font-weight:bold}
.cart-panel{display:none;position:fixed;z-index:10;bottom:75px;left:12px;right:12px;max-width:480px;margin:auto;background:#fffaf2;border:2px solid #c6a15b;border-radius:12px;padding:20px;max-height:75vh;overflow:auto}
.cart-line{display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #ddd}
.cart-line button{background:#35121f;color:white;border:0;padding:8px}
.cart-panel label{display:block;margin-top:12px}
.cart-panel input,.cart-panel select{width:100%;padding:12px;margin-top:6px}
.cart-send{width:100%;padding:15px;margin-top:18px;background:#218c55;color:white;border:0;font-weight:bold}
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
<select id="tipo"><option>Delivery</option><option>Retirada no local</option></select>
<label>Endereço para entrega</label>
<input id="endereco" placeholder="Seu endereço">
<p>Valores confirmados pelo WhatsApp.</p>
<button class="cart-send">Enviar pedido pelo WhatsApp</button>`;
document.body.appendChild(painel);

function atualizar(){
 const lista=Object.entries(carrinho);
 const total=lista.reduce((s,[n,q])=>s+q,0);
 botaoCarrinho.textContent=`Meu pedido (${total})`;
 painel.querySelector("#itens").innerHTML=lista.length?lista.map(([n,q])=>
 `<div class="cart-line"><span>${n} × ${q}</span><span><button data-op="menos" data-n="${n}">−</button> <button data-op="mais" data-n="${n}">+</button></span></div>`
 ).join(""):"Seu pedido está vazio.";
}
document.querySelectorAll(".food-card").forEach(card=>{
 const nome=card.querySelector("h3").textContent.trim();
 const b=document.createElement("button");
 b.className="add-cart";
 b.textContent="＋ Adicionar ao pedido";
 b.onclick=()=>{carrinho[nome]=(carrinho[nome]||0)+1;atualizar();painel.style.display="block"};
 card.querySelector(".food-info").appendChild(b);
});
botaoCarrinho.onclick=()=>painel.style.display=painel.style.display==="block"?"none":"block";
painel.querySelector("#fechar").onclick=()=>painel.style.display="none";
painel.querySelector("#itens").onclick=e=>{
 const b=e.target.closest("button[data-op]");
 if(!b)return;
 const n=b.dataset.n;
 carrinho[n]+=b.dataset.op==="mais"?1:-1;
 if(carrinho[n]<=0)delete carrinho[n];
 atualizar();
};
painel.querySelector(".cart-send").onclick=()=>{
 const lista=Object.entries(carrinho);
 if(!lista.length){alert("Adicione um prato primeiro.");return;}
 const tipo=painel.querySelector("#tipo").value;
 const endereco=painel.querySelector("#endereco").value.trim();
 if(tipo==="Delivery"&&!endereco){alert("Informe o endereço.");return;}
 let msg="Olá! Meu pedido na Delícias da Nanda:\n";
 lista.forEach(([n,q])=>msg+=`- ${n}: ${q} unidade(s)\n`);
 msg+=`\nRecebimento: ${tipo}`;
 if(tipo==="Delivery")msg+=`\nEndereço: ${endereco}`;
 msg+="\nPor favor, confirme os valores.";
 window.open("https://wa.me/5517991828320?text="+encodeURIComponent(msg),"_blank");
};
atualizar();
