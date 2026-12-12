const express = require('express');
const path = require('path');
const router = require('./router');

const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/api', router);

// Rota para páginas inexistentes.
app.use((req, res) => {
  res.status(404).json({ mensagem: 'Rota não encontrada.' });
});

// Tratamento geral de erros.
app.use((err, req, res, next) => {
  console.error('Erro:', err.message);
  res.status(err.status || 500).json({
    mensagem: err.message || 'Erro interno do servidor.'
  });
});

module.exports = app;