const WHATSAPP = "5521999394999";

// Os produtos ficam em produtos.json (editado pelo painel da marca).
let produtos=[];

const grid=document.getElementById("grid"), bag=document.getElementById("bag");
const painel=document.getElementById("sacola"), lista=document.getElementById("itens");
const vazia=document.getElementById("vazia"), rodape=document.getElementById("rodape");
const totalEl=document.getElementById("total"), pedir=document.getElementById("pedir");
const brl=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});

// Peça sem foto: mostra um desenho conforme o nome (vestido, calça ou camiseta).
function icone(nome){
  const n=nome.toLowerCase();
  if(/vestido|saia|macac/.test(n)) return {id:"dress",h:80};
  if(/calça|calca|short|bermuda|legging/.test(n)) return {id:"pants",h:80};
  return {id:"tee",h:60};
}

// Sacola: "nome|tamanho|cor" -> { produto, tamanho, cor, qtd }
const sacola=new Map();
let cardId=0;

// Texto da variação: "Tamanho M · Cor Lilás"
const variacao=(tamanho,cor,sep=" · ")=>[`Tamanho ${tamanho}`,cor&&`Cor ${cor}`].filter(Boolean).join(sep);

function mudar(produto,tamanho,cor,delta){
  const chave=`${produto.nome}|${tamanho}|${cor||""}`;
  const item=sacola.get(chave)||{produto,tamanho,cor,qtd:0};
  item.qtd+=delta;
  if(item.qtd<=0) sacola.delete(chave); else sacola.set(chave,item);
  atualizarSacola();
}

function atualizarSacola(){
  const itens=[...sacola.values()];
  const qtdTotal=itens.reduce((s,x)=>s+x.qtd,0);
  const valor=itens.reduce((s,x)=>s+x.qtd*x.produto.preco,0);
  bag.textContent=`Sacola (${qtdTotal})`;

  vazia.hidden=itens.length>0;
  rodape.hidden=itens.length===0;
  lista.innerHTML="";
  itens.forEach(({produto,tamanho,cor,qtd})=>{
    const li=document.createElement("li");
    li.innerHTML=`<strong></strong>
      <div class="qtd"><button type="button">−</button><output></output><button type="button">+</button></div>
      <span></span>`;
    li.querySelector("strong").textContent=produto.nome;
    li.querySelector("output").textContent=qtd;
    li.querySelector("span").textContent=`${brl(produto.preco)} · ${variacao(tamanho,cor)}`;
    const [menos,mais]=li.querySelectorAll(".qtd button");
    const desc=`${produto.nome}, ${variacao(tamanho,cor,", ")}`;
    menos.setAttribute("aria-label",`Remover um ${desc}`);
    mais.setAttribute("aria-label",`Adicionar mais um ${desc}`);
    menos.addEventListener("click",()=>mudar(produto,tamanho,cor,-1));
    mais.addEventListener("click",()=>mudar(produto,tamanho,cor,1));
    lista.appendChild(li);
  });
  totalEl.textContent=brl(valor);

  const linhas=itens.map(({produto,tamanho,cor,qtd})=>`• ${qtd}x ${produto.nome} (${variacao(tamanho,cor,", ")}): ${brl(qtd*produto.preco)}`);
  const msg=`Olá! Quero fazer este pedido pelo site:\n\n${linhas.join("\n")}\n\nTotal: ${brl(valor)}\n\nPode confirmar a disponibilidade?`;
  pedir.href=`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
}

function render(cat){
  grid.innerHTML="";
  const visiveis=produtos.filter(x=>cat==="todas"||x.categoria===cat);
  if(!visiveis.length){ grid.innerHTML=`<p class="sem-produtos">Novidades em breve nesta categoria.</p>`; return; }
  visiveis.forEach((x,idx)=>{
    const el=document.createElement("article");
    el.className="card";
    el.innerHTML=`<div class="thumb" style="background:var(--c${idx%6+1});color:var(--icon)"></div>
    <h3></h3><p class="desc"></p><div class="meta"><span class="price"></span></div>
    <fieldset class="cores"><legend>Cor: <b>escolha</b></legend></fieldset>
    <fieldset class="tamanhos"><legend>Tamanho</legend></fieldset>
    <p class="aviso-tam" role="status"></p>
    <button class="add" type="button">Adicionar à sacola</button>`;
    const thumb=el.querySelector(".thumb");
    const mostrarFoto=(src,alt)=>{
      if(src){
        thumb.innerHTML="";
        const img=document.createElement("img");
        img.src=src; img.alt=alt; img.loading="lazy";
        thumb.appendChild(img);
      } else {
        const ic=icone(x.nome);
        thumb.innerHTML=`<svg viewBox="0 0 64 ${ic.h}" aria-hidden="true"><use href="#${ic.id}"/></svg>`;
      }
    };
    mostrarFoto(x.foto,x.nome);
    el.querySelector("h3").textContent=x.nome;
    const desc=el.querySelector(".desc");
    if(x.descricao) desc.textContent=x.descricao; else desc.remove();
    el.querySelector(".price").textContent=brl(x.preco);
    // Botões de tamanho (um só tamanho já vem marcado)
    const tams=Array.isArray(x.tamanhos)?x.tamanhos:String(x.tamanhos||"Único").split(",").map(t=>t.trim()).filter(Boolean);
    const grupo=el.querySelector(".tamanhos"), aviso=el.querySelector(".aviso-tam");
    const nomeGrupo=`tam-${++cardId}`;
    tams.forEach(t=>{
      const lb=document.createElement("label");
      lb.innerHTML=`<input type="radio"><span></span>`;
      const inp=lb.querySelector("input");
      inp.name=nomeGrupo; inp.value=t; inp.checked=tams.length===1;
      inp.addEventListener("change",()=>{aviso.textContent="";});
      lb.querySelector("span").textContent=t;
      grupo.appendChild(lb);
    });
    // Cores (só aparecem se a peça tiver cores cadastradas no painel)
    const cores=(Array.isArray(x.cores)?x.cores:[]).filter(c=>c&&c.nome);
    const grupoCor=el.querySelector(".cores"), nomeCor=grupoCor.querySelector("legend b");
    if(!cores.length) grupoCor.remove();
    else cores.forEach(c=>{
      const lb=document.createElement("label");
      lb.innerHTML=`<input type="radio"><span></span>`;
      const inp=lb.querySelector("input"), sw=lb.querySelector("span");
      inp.name=`cor-${cardId}`; inp.value=c.nome; inp.setAttribute("aria-label",c.nome);
      if(c.amostra){ sw.className="amostra"; sw.style.background=c.amostra; sw.title=c.nome; }
      else { sw.className="nome-cor"; sw.textContent=c.nome; }
      inp.checked=cores.length===1;
      inp.addEventListener("change",()=>{
        aviso.textContent=""; nomeCor.textContent=c.nome;
        mostrarFoto(c.foto||x.foto,`${x.nome}, cor ${c.nome}`);
      });
      grupoCor.appendChild(lb);
    });
    if(cores.length===1){ nomeCor.textContent=cores[0].nome; if(cores[0].foto) mostrarFoto(cores[0].foto,`${x.nome}, cor ${cores[0].nome}`); }

    const b=el.querySelector(".add");
    b.addEventListener("click",()=>{
      const sel=grupo.querySelector("input:checked");
      const selCor=cores.length?grupoCor.querySelector("input:checked"):null;
      const faltaCor=cores.length&&!selCor;
      if(!sel||faltaCor){
        aviso.textContent=!sel&&faltaCor?"Escolha a cor e o tamanho.":faltaCor?"Escolha uma cor.":"Escolha um tamanho.";
        return;
      }
      mudar(x,sel.value,selCor?selCor.value:"",1);
      b.textContent="Adicionado"; b.classList.add("ok");
      setTimeout(()=>{b.textContent="Adicionar à sacola";b.classList.remove("ok")},1400);
    });
    grid.appendChild(el);
  });
}

document.querySelectorAll(".cats button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".cats button").forEach(o=>o.setAttribute("aria-pressed",o===b));
  render(b.dataset.cat);
}));

bag.addEventListener("click",()=>painel.showModal());
document.getElementById("fechar").addEventListener("click",()=>painel.close());
painel.addEventListener("click",e=>{ // clique fora do painel fecha
  const r=painel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) painel.close();
});

// Configurações da página (painel > Página inicial): manutenção e destaque do topo.
// Para ver o site normal com a manutenção ligada, abra o endereço com ?previa no final.
const liberarPagina=()=>document.documentElement.classList.remove("verificando");
setTimeout(liberarPagina,2500); // segurança: nunca deixa a página escondida
// Textos do site (painel > Textos do site). Se o arquivo falhar, ficam os textos do HTML.
function aplicarTextos(t){
  if(!t) return;
  const pegar=chave=>chave.split(".").reduce((o,k)=>o&&o[k],t);
  document.querySelectorAll("[data-texto]").forEach(el=>{
    const v=pegar(el.dataset.texto);
    if(typeof v==="string"&&v.trim()) el.textContent=v.trim();
  });
  const insta=t.contato&&t.contato.instagram_texto;
  if(insta&&insta.trim()){ // deixa o @perfil em negrito
    const p=document.getElementById("insta-texto"); p.textContent="";
    insta.trim().split(/(@[\w.]+[\w])/).forEach((parte,i)=>{
      if(i%2){ const b=document.createElement("strong"); b.textContent=parte; p.append(b); } else p.append(parte);
    });
  }
  const itens=t.diferenciais&&t.diferenciais.itens;
  if(Array.isArray(itens)&&itens.length){
    const ul=document.getElementById("diferenciais-lista"); ul.innerHTML="";
    itens.filter(i=>i&&(i.titulo||i.texto)).forEach(i=>{
      const li=document.createElement("li"), s=document.createElement("strong"), sp=document.createElement("span");
      s.textContent=i.titulo||""; sp.textContent=i.texto||""; li.append(s,sp); ul.append(li);
    });
  }
  const end=t.contato&&t.contato.endereco&&t.contato.endereco.trim();
  if(end){
    const q=encodeURIComponent(end);
    document.getElementById("mapa").src=`https://www.google.com/maps?q=${q}&output=embed`;
    document.getElementById("como-chegar").href=`https://www.google.com/maps/search/?api=1&query=${q}`;
  }
}
const textosProntos=fetch("textos.json",{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(aplicarTextos).catch(()=>{});

fetch("site.json",{cache:"no-cache"})
  .then(r=>r.ok?r.json():null)
  .then(cfg=>{
    if(!cfg) return;
    if(cfg.manutencao && !new URLSearchParams(location.search).has("previa")){
      document.body.classList.add("em-manutencao");
      document.getElementById("manutencao").hidden=false;
      if(cfg.manutencao_mensagem) document.getElementById("manutencao-msg").textContent=cfg.manutencao_mensagem;
      else document.getElementById("manutencao-msg").remove();
      document.title="AG Clothing — Voltamos em breve";
      return;
    }
    if(cfg.cnpj){ document.getElementById("cnpj").textContent=cfg.cnpj; document.getElementById("rodape-cnpj").hidden=false; }
    const box=document.getElementById("destaque"), nome=document.getElementById("destaque-nome");
    if(cfg.colecao_nome) nome.textContent=cfg.colecao_nome; else nome.remove();
    // aceita a lista nova (colecao_imagens) e o campo antigo (colecao_imagem)
    const fotos=(Array.isArray(cfg.colecao_imagens)?cfg.colecao_imagens:[cfg.colecao_imagem])
      .map(f=>typeof f==="string"?f:f&&f.foto).filter(Boolean);
    if(fotos.length) montarCarrossel(box,fotos,cfg.colecao_nome||"Coleção em destaque");
  })
  .catch(()=>{})
  .then(()=>textosProntos)
  .finally(liberarPagina);

// Carrossel das fotos do topo: troca sozinho a cada 5 s, com setas, bolinhas e deslize no celular.
function montarCarrossel(box,fotos,nome){
  const imgs=fotos.map((src,i)=>{
    const img=document.createElement("img");
    img.src=src; img.alt=fotos.length>1?`${nome} — foto ${i+1} de ${fotos.length}`:nome;
    if(i>0){ img.loading="lazy"; img.setAttribute("aria-hidden","true"); }
    if(i===0) img.classList.add("ativa");
    img.onerror=()=>img.remove();
    return img;
  });
  imgs[0].onload=()=>{ box.querySelector("svg")?.remove(); box.classList.add("com-foto"); };
  box.prepend(...imgs);
  if(imgs.length<2) return;

  let atual=0, timer=null;
  const pontos=document.createElement("div"); pontos.className="pontos";
  const bolinhas=imgs.map((_,i)=>{
    const b=document.createElement("button");
    b.type="button"; b.setAttribute("aria-label",`Ver foto ${i+1}`);
    b.onclick=()=>{ ir(i); reiniciar(); };
    pontos.append(b); return b;
  });
  const seta=(lado,txt,passo)=>{
    const b=document.createElement("button");
    b.type="button"; b.className="seta "+lado; b.setAttribute("aria-label",txt); b.textContent=lado==="ant"?"‹":"›";
    b.onclick=()=>{ ir(atual+passo); reiniciar(); };
    return b;
  };
  box.append(seta("ant","Foto anterior",-1),seta("prox","Próxima foto",1),pontos);
  box.classList.add("carrossel");

  function ir(n){
    atual=(n+imgs.length)%imgs.length;
    imgs.forEach((img,i)=>{ img.classList.toggle("ativa",i===atual); img.toggleAttribute("aria-hidden",i!==atual); if(i===atual) img.loading="eager"; });
    bolinhas.forEach((b,i)=>b.setAttribute("aria-current",i===atual?"true":"false"));
  }
  const parado=matchMedia("(prefers-reduced-motion: reduce)").matches;
  function reiniciar(){ clearInterval(timer); if(!parado) timer=setInterval(()=>{ if(!document.hidden) ir(atual+1); },5000); }
  box.addEventListener("mouseenter",()=>clearInterval(timer));
  box.addEventListener("mouseleave",reiniciar);
  let x0=null;
  box.addEventListener("touchstart",e=>{ x0=e.touches[0].clientX; },{passive:true});
  box.addEventListener("touchend",e=>{
    if(x0===null) return; const dx=e.changedTouches[0].clientX-x0; x0=null;
    if(Math.abs(dx)>40){ ir(atual+(dx<0?1:-1)); reiniciar(); }
  });
  ir(0); reiniciar();
}

atualizarSacola();
fetch("produtos.json",{cache:"no-cache"})
  .then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
  .then(dados=>{
    produtos=(dados.produtos||[]).filter(p=>p.disponivel!==false);
    render("todas");
  })
  .catch(()=>{
    grid.innerHTML=`<p class="sem-produtos">Não foi possível carregar a coleção agora. Fale com a gente pelo WhatsApp.</p>`;
  });
