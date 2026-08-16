# Tabela Periódica Interativa

Site estático em português com os 118 elementos químicos, pesquisa por nome, símbolo ou número atômico, filtros por classificação e um painel detalhado de propriedades.

## Abrir localmente

O projeto não possui dependências. Abra `index.html` diretamente no navegador ou, para servir por HTTP, execute na pasta do projeto:

```powershell
python -m http.server 4173
```

Depois acesse `http://localhost:4173`.

## Validar

```powershell
node --test .\tests\data.test.js
node --check .\app.js
```

## Atualizar os dados

As propriedades foram obtidas da tabela periódica do PubChem. Para regenerar `elements-data.js` com a versão atual da fonte:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-elements.ps1
```

Os nomes em português seguem a Tabela Periódica da Sociedade Brasileira de Química (SBQ), edição 2025.

## Fontes

- [Tabela Periódica da SBQ](https://www.sbq.org.br/blog/download-da-tabela-periodica-dos-elementos-sbq-2025/)
- [PubChem PUG REST](https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest)

O projeto é exclusivamente local neste momento e não contém configuração de publicação.
