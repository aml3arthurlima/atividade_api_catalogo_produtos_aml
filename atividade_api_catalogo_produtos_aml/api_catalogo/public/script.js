const listaProdutos = document.getElementById('listaProdutos');
const mensagem = document.getElementById('mensagem');
const formBusca = document.getElementById('formBusca');
const campoBusca = document.getElementById('campoBusca');
const categoria = document.getElementById('categoria');
const ordenarPor = document.getElementById('ordenarPor');
const ordem = document.getElementById('ordem');
const limite = document.getElementById('limite');
const anterior = document.getElementById('anterior');
const proxima = document.getElementById('proxima');
const infoPagina = document.getElementById('infoPagina');

let paginaAtual = 1;
let totalPaginas = 1;
let termoBusca = '';

function formatarPreco(valor) {
  return Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'USD'
  });
}

async function carregarCategorias() {
  try {
    const resposta = await fetch('/api/categorias');

    if (!resposta.ok) {
      throw new Error('Não foi possível carregar as categorias.');
    }

    const categorias = await resposta.json();

    categorias.forEach(nome => {
      const opcao = document.createElement('option');
      opcao.value = nome;
      opcao.textContent = nome;
      categoria.appendChild(opcao);
    });

  } catch (erro) {
    mensagem.textContent = erro.message;
  }
}

function criarCard(produto) {
  const card = document.createElement('article');
  card.className = 'produto';

  const imagem = document.createElement('img');
  imagem.src = produto.imagem;
  imagem.alt = produto.titulo;
  imagem.loading = 'lazy';

  const categoriaTexto = document.createElement('p');
  categoriaTexto.className = 'categoria-produto';
  categoriaTexto.textContent = produto.categoria;

  const titulo = document.createElement('h2');
  titulo.textContent = produto.titulo;

  const descricao = document.createElement('p');
  descricao.className = 'descricao';
  descricao.textContent = produto.descricao;

  const preco = document.createElement('p');
  preco.className = 'preco';
  preco.textContent = formatarPreco(produto.preco);

  const estoque = document.createElement('p');
  estoque.className = 'estoque';
  estoque.textContent = `Estoque: ${produto.estoque} unidades`;

  const botao = document.createElement('button');
  botao.type = 'button';
  botao.textContent = 'Ver detalhes';

  botao.addEventListener('click', () => mostrarDetalhes(produto.id));

  card.append(
    imagem,
    categoriaTexto,
    titulo,
    descricao,
    preco,
    estoque,
    botao
  );

  return card;
}

async function mostrarDetalhes(id) {
  try {
    const resposta = await fetch(`/api/produtos/${id}`);
    const produto = await resposta.json();

    if (!resposta.ok) {
      throw new Error(produto.mensagem || 'Erro ao consultar produto.');
    }

    alert(
      `Produto: ${produto.titulo}\n` +
      `Descrição: ${produto.descricao}\n` +
      `Preço: ${formatarPreco(produto.preco)}\n` +
      `Categoria: ${produto.categoria}\n` +
      `Estoque: ${produto.estoque}`
    );

  } catch (erro) {
    alert(erro.message);
  }
}

async function carregarProdutos() {
  mensagem.textContent = 'Carregando produtos...';
  listaProdutos.innerHTML = '';

  const parametros = new URLSearchParams({
    page: paginaAtual,
    limit: limite.value
  });

  if (categoria.value) {
    parametros.set('categoria', categoria.value);
  }

  if (termoBusca) {
    parametros.set('nome', termoBusca);
  }

  if (ordenarPor.value) {
    parametros.set('ordenarPor', ordenarPor.value);
    parametros.set('ordem', ordem.value);
  }

  try {
    const resposta = await fetch(`/api/produtos?${parametros.toString()}`);
    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem || 'Não foi possível carregar os produtos.');
    }

    totalPaginas = Math.max(dados.paginacao.totalPaginas, 1);

    if (dados.produtos.length === 0) {
      mensagem.textContent = 'Nenhum produto encontrado.';
    } else {
      mensagem.textContent =
        `${dados.paginacao.total} produto(s) encontrado(s).`;

      dados.produtos.forEach(produto => {
        listaProdutos.appendChild(criarCard(produto));
      });
    }

    infoPagina.textContent =
      `Página ${paginaAtual} de ${totalPaginas}`;

    anterior.disabled = paginaAtual <= 1;
    proxima.disabled = paginaAtual >= totalPaginas;

  } catch (erro) {
    mensagem.textContent = erro.message;
    anterior.disabled = true;
    proxima.disabled = true;
  }
}

// Pesquisa de produtos.
formBusca.addEventListener('submit', evento => {
  evento.preventDefault();

  termoBusca = campoBusca.value.trim();
  paginaAtual = 1;

  carregarProdutos();
});

// Limpar pesquisa.
document.getElementById('limparBusca').addEventListener('click', () => {
  campoBusca.value = '';
  termoBusca = '';
  paginaAtual = 1;

  carregarProdutos();
});

// Alteração dos filtros e da ordenação.
[categoria, ordenarPor, ordem, limite].forEach(controle => {
  controle.addEventListener('change', () => {
    paginaAtual = 1;
    carregarProdutos();
  });
});

// Página anterior.
anterior.addEventListener('click', () => {
  if (paginaAtual > 1) {
    paginaAtual--;
    carregarProdutos();
  }
});

// Próxima página.
proxima.addEventListener('click', () => {
  if (paginaAtual < totalPaginas) {
    paginaAtual++;
    carregarProdutos();
  }
});

// Inicialização.
carregarCategorias();
carregarProdutos();