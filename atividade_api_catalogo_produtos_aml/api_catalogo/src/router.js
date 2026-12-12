const express = require('express');
const router = express.Router();

const API_URL = 'https://dummyjson.com';

// Faz a requisição à API externa e verifica se ela foi bem-sucedida.
async function buscarDados(url) {
  const resposta = await fetch(url);

  if (!resposta.ok) {
    const erro = new Error(`Falha ao consultar a API externa (HTTP ${resposta.status}).`);
    erro.status = resposta.status;
    throw erro;
  }

  return resposta.json();
}

// Retorna somente os atributos solicitados no projeto.
function selecionarAtributos(produto) {
  return {
    id: produto.id,
    titulo: produto.title,
    descricao: produto.description,
    preco: produto.price,
    categoria: produto.category,
    estoque: produto.stock,
    imagem: produto.thumbnail
  };
}

// Busca todos os produtos e aplica filtros, ordenação e paginação.
async function listarProdutos(query) {
  const dados = await buscarDados(`${API_URL}/products?limit=0`);
  let produtos = dados.products.map(selecionarAtributos);

  const categoria = query.categoria;
  const nome = query.nome;
  const ordenarPor = query.ordenarPor;
  const ordem = (query.ordem || 'asc').toLowerCase();

  if (categoria) {
    produtos = produtos.filter(produto => produto.categoria === categoria);
  }

  if (nome) {
    const termo = nome.trim().toLowerCase();
    produtos = produtos.filter(produto =>
      produto.titulo.toLowerCase().includes(termo)
    );
  }

  if (ordenarPor) {
    if (!['titulo', 'preco'].includes(ordenarPor)) {
      const erro = new Error('Ordenação inválida. Utilize ordenarPor=titulo ou ordenarPor=preco.');
      erro.status = 400;
      throw erro;
    }

    if (!['asc', 'desc'].includes(ordem)) {
      const erro = new Error('Ordem inválida. Utilize ordem=asc ou ordem=desc.');
      erro.status = 400;
      throw erro;
    }

    produtos.sort((a, b) => {
      let comparacao;

      if (ordenarPor === 'preco') {
        comparacao = a.preco - b.preco;
      } else {
        comparacao = a.titulo.localeCompare(b.titulo, 'pt-BR');
      }

      return ordem === 'desc' ? -comparacao : comparacao;
    });
  }

  const page = Number(query.page || 1);
  const limit = Number(query.limit || 8);

  if (!Number.isInteger(page) || page < 1) {
    const erro = new Error('O parâmetro page deve ser um número inteiro maior que zero.');
    erro.status = 400;
    throw erro;
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    const erro = new Error('O parâmetro limit deve ser um número inteiro entre 1 e 100.');
    erro.status = 400;
    throw erro;
  }

  const total = produtos.length;
  const totalPages = Math.ceil(total / limit);
  const inicio = (page - 1) * limit;
  const itens = produtos.slice(inicio, inicio + limit);

  return {
    produtos: itens,
    paginacao: {
      pagina: page,
      limite: limit,
      total,
      totalPaginas: totalPages
    }
  };
}

// GET /api/produtos
router.get('/produtos', async (req, res, next) => {
  try {
    const resultado = await listarProdutos(req.query);
    res.status(200).json(resultado);
  } catch (erro) {
    next(erro);
  }
});

// GET /api/produtos/buscar?nome=phone
router.get('/produtos/buscar', async (req, res, next) => {
  try {
    if (!req.query.nome || !req.query.nome.trim()) {
      return res.status(400).json({ mensagem: 'Informe o parâmetro nome para pesquisar.' });
    }

    const resultado = await listarProdutos(req.query);
    res.status(200).json(resultado);
  } catch (erro) {
    next(erro);
  }
});

// GET /api/produtos/:id
router.get('/produtos/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ mensagem: 'O ID deve ser um número inteiro positivo.' });
    }

    const produto = await buscarDados(`${API_URL}/products/${id}`);
    res.status(200).json(selecionarAtributos(produto));
  } catch (erro) {
    if (erro.status === 404) {
      return res.status(404).json({ mensagem: 'Produto não encontrado.' });
    }
    next(erro);
  }
});

// GET /api/categorias
router.get('/categorias', async (req, res, next) => {
  try {
    const categorias = await buscarDados(`${API_URL}/products/category-list`);
    res.status(200).json(categorias);
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;