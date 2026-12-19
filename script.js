const WHATSAPP = "5521999394999";

// Os produtos ficam em produtos.json (editado pelo painel da marca).
let produtos=[];

const grid=document.getElementById("grid"), bag=document.getElementById("bag");
const painel=document.getElementById("sacola"), lista=document.getElementById("itens");
const vazia=document.getElementById("vazia"), rodape=document.getElementById("rodape");
const totalEl=document.getElementById("total"), pedir=document.getElementById("pedir");
const brl=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});

// Os dados (produtos, categorias, textos, topo) são lidos direto do GitHub, onde o painel
// salva: assim o que se publica no painel aparece no site sem nova publicação na Netlify
// (pode levar até ~5 min por causa do cache do GitHub). Se o GitHub falhar, usa a cópia
// publicada no site. No computador (localhost) usa sempre os arquivos locais.
const GITHUB=/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)?"":"https://raw.githubusercontent.com/agclothing/site-agclothing/main/";
function lerDados(arquivo){
  const local=()=>fetch(arquivo,{cache:"no-cache"}).then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); });
  if(!GITHUB) return local();
  return fetch(GITHUB+arquivo,{cache:"no-cache"})
    .then(r=>{ if(!r.ok) throw new Error(r.status); return r.json(); })
    .catch(local);
}

// Link do Google Drive -> endereço que funciona como imagem (o arquivo precisa estar
// compartilhado como "Qualquer pessoa com o link"). Outros links ficam como estão.
function driveId(src){
  const m=String(src||"").match(/(?:drive|docs)\.google\.com\/.*?(?:\/d\/|[?&]id=)([\w-]{20,})/);
  return m&&m[1];
}
// Endereços possíveis de uma foto, na ordem de tentativa.
function enderecosImagem(src){
  const id=driveId(src);
  if(id) return [`https://lh3.googleusercontent.com/d/${id}=w1600`,`https://drive.google.com/thumbnail?id=${id}&sz=w1600`];
  // Foto enviada pelo painel (caminho do site): se ainda não estiver publicada, busca no GitHub.
  if(GITHUB&&src&&!/^(https?:|data:|\/\/)/.test(src)) return [src,GITHUB+src.replace(/^\//,"")];
  return [src];
}
// Coloca a foto na <img>, tentando o próximo endereço se um falhar.
function carregarImagem(img,src,falhou){
  const lista=enderecosImagem(src);
  let i=0;
  img.onerror=()=>{ if(++i<lista.length) img.src=lista[i]; else if(falhou) falhou(); };
  img.referrerPolicy="no-referrer";
  img.src=lista[0];
}

// Categorias: o mesmo nome escrito com ou sem acento/maiúscula conta como igual.
const chaveCat=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();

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
  const visiveis=produtos.filter(x=>cat==="todas"||chaveCat(x.categoria)===chaveCat(cat));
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
        img.alt=alt; img.loading="lazy";
        carregarImagem(img,src);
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

// Botões de filtro: vêm de categorias.json (painel > Catálogo > Botões de categoria).
// Se o arquivo falhar, ficam os botões escritos no HTML.
const cats=document.querySelector(".cats");
let catAtual="todas", carregou=false;
cats.addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  cats.querySelectorAll("button").forEach(o=>o.setAttribute("aria-pressed",o===b));
  catAtual=b.dataset.cat;
  if(carregou) render(catAtual);
});
const categoriasProntas=lerDados("categorias.json")
  .then(d=>{
    const lista=(d&&Array.isArray(d.categorias)?d.categorias:[])
      .map(c=>(typeof c==="string"?c:c&&c.nome||"").trim()).filter(n=>n&&chaveCat(n)!=="todas");
    if(!lista.length) return;
    cats.querySelectorAll("button:not([data-cat='todas'])").forEach(b=>b.remove());
    lista.forEach(nome=>{
      const b=document.createElement("button");
      b.type="button"; b.dataset.cat=nome; b.textContent=nome; b.setAttribute("aria-pressed","false");
      cats.append(b);
    });
  })
  .catch(()=>{});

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
const textosProntos=lerDados("textos.json").then(aplicarTextos).catch(()=>{});

lerDados("site.json")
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
    img.alt=fotos.length>1?`${nome} — foto ${i+1} de ${fotos.length}`:nome;
    if(i>0){ img.loading="lazy"; img.setAttribute("aria-hidden","true"); }
    if(i===0) img.classList.add("ativa");
    img.onload=()=>{ box.querySelector("svg")?.remove(); box.classList.add("com-foto"); };
    carregarImagem(img,src,()=>img.remove());
    return img;
  });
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
lerDados("produtos.json")
  .then(dados=>{
    produtos=(dados.produtos||[]).filter(p=>p.disponivel!==false);
    carregou=true;
    render(catAtual);
  })
  .catch(()=>{
    grid.innerHTML=`<p class="sem-produtos">Não foi possível carregar a coleção agora. Fale com a gente pelo WhatsApp.</p>`;
  });
