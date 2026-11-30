const CHAVE = "deliciasNandaCardapio";

const iniciais = [
 {id:1,nome:"Batata recheada",descricao:"Uma opção cremosa e bem servida, com recheios a escolher.",preco:"",imagem:"https://d135llbe2j366l.cloudfront.net/compressed/batata-recheada-com-calabresa-e-mussarela-google.webp",ativo:true},
 {id:2,nome:"Caldo verde",descricao:"Uma receita clássica para aproveitar colherada por colherada.",preco:"",imagem:"https://static.itdg.com.br/images/1200-630/974c57ce66fa7a676d1566a80ea1c63f/isa-editorial-2025-06-11t164051.767.jpg",ativo:true},
 {id:3,nome:"Mocotó",descricao:"Um prato cheio de tradição e sabor brasileiro.",preco:"",imagem:"https://static.itdg.com.br/images/1200-630/a07115daabfd1f8ee862e0ec4b801435/caldo-de-mocoto.jpg",ativo:true},
 {id:4,nome:"Dobradinha",descricao:"Uma delícia tradicional para quem aprecia comida de verdade.",preco:"",imagem:"https://p2.trrsf.com/image/fget/cf/774/0/images.terra.com/2021/03/12/dobradinha.png",ativo:true}
];

let pratos;
try {
 const dados = JSON.parse(localStorage.getItem(CHAVE));
 pratos = Array.isArray(dados) ? dados : iniciais;
} catch {
 pratos = iniciais;
}

let editando = null;

const campo = id => document.getElementById(id);
const lista = campo("lista");

function salvarDados(){
 localStorage.setItem(CHAVE, JSON.stringify(pratos));
}

function escapar(valor){
 return String(valor ?? "").replace(/[&<>"']/g, letra => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[letra]));
}

function mostrar(){
 lista.innerHTML = "";

 if(!pratos.length){
  lista.innerHTML = '<p class="vazio">Nenhum prato cadastrado.</p>';
  return;
 }

 pratos.forEach(prato => {
  const item = document.createElement("article");
  item.className = "prato";

  const preco = prato.preco !== ""
   ? Number(prato.preco).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})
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

  item.querySelector('[data-acao="editar"]').onclick = () => editar(prato.id);

  item.querySelector('[data-acao="status"]').onclick = () => {
   prato.ativo = !prato.ativo;
   salvarDados();
   mostrar();
  };

  item.querySelector('[data-acao="excluir"]').onclick = () => {
   if(confirm("Deseja excluir " + prato.nome + "?")){
    pratos = pratos.filter(p => p.id !== prato.id);
    salvarDados();
    mostrar();
   }
  };

  lista.appendChild(item);
 });
}

function limpar(){
 campo("nome").value = "";
 campo("descricao").value = "";
 campo("preco").value = "";
 campo("imagem").value = "";
 editando = null;
 campo("titulo-form").textContent = "Cadastrar prato";
 campo("salvar").textContent = "Salvar prato";
 campo("cancelar").hidden = true;
}

function editar(id){
 const prato = pratos.find(p => p.id === id);
 if(!prato) return;

 editando = id;
 campo("nome").value = prato.nome;
 campo("descricao").value = prato.descricao;
 campo("preco").value = prato.preco;
 campo("imagem").value = prato.imagem;
 campo("titulo-form").textContent = "Editar prato";
 campo("salvar").textContent = "Salvar alterações";
 campo("cancelar").hidden = false;
 window.scrollTo({top:0,behavior:"smooth"});
}

campo("salvar").onclick = () => {
 const nome = campo("nome").value.trim();
 const descricao = campo("descricao").value.trim();
 const preco = campo("preco").value;
 const imagem = campo("imagem").value.trim();

 if(!nome){
  alert("Informe o nome do prato.");
  return;
 }

 if(preco !== "" && (!Number.isFinite(Number(preco)) || Number(preco) < 0)){
  alert("Informe um preço válido.");
  return;
 }

 if(imagem && !/^https?:\/\//i.test(imagem)){
  alert("A imagem precisa começar com https:// ou http://");
  return;
 }

 if(editando !== null){
  const prato = pratos.find(p => p.id === editando);
  if(prato) Object.assign(prato,{nome,descricao,preco,imagem});
 } else {
  pratos.push({
   id:Date.now(),
   nome,descricao,preco,imagem,ativo:true
  });
 }

 salvarDados();
 limpar();
 mostrar();
 alert("Cardápio salvo com sucesso!");
};

campo("cancelar").onclick = limpar;

salvarDados();
mostrar();
