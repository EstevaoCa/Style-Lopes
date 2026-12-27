# Style Lopes

Site estático da Style Lopes para assistência técnica e venda de eletrodomésticos.

## Estrutura do projeto

```text
Style-Lopes/
├── index.html                 # Página principal da loja
├── admin.html                 # Painel administrativo
├── assets/
│   ├── css/                   # Estilos do site, loja e painel
│   ├── images/                # Imagens locais, incluindo as fotos do slide
│   └── js/                    # Comportamentos da loja, painel e Supabase
└── database/
    └── supabase-schema.sql    # Estrutura do banco Supabase
```

As páginas HTML permanecem na raiz para preservar os endereços atuais e permitir a publicação como site estático.

## Onde fazer alterações

- Conteúdo e estrutura das páginas: `index.html` e `admin.html`.
- Estilos: arquivos em `assets/css/`.
- Carrossel, menu e vitrine de produtos: `assets/js/script.js`.
- Cadastro e gerenciamento de produtos: `assets/js/admin.js`.
- Conexão do site com Supabase: `assets/js/supabase-config.js`.
- Estrutura das tabelas e do armazenamento: `database/supabase-schema.sql`.

## Fotos do carrossel

Adicione as imagens em `assets/images/` usando nomes em minúsculas e numeração sequencial:

```text
slide1.jpg
slide2.jpg
slide3.jpg
...
slide10.jpg
```

Também são aceitas as extensões `.jpeg`, `.png` e `.webp` (por exemplo, `slide2.webp`). Números sem imagem são ignorados. Se não houver nenhuma imagem local com esse padrão, o site usa as imagens alternativas definidas em `index.html`.

## Publicação

O projeto não exige etapa de compilação: publique os arquivos mantendo a estrutura de pastas. O Supabase precisa estar configurado para que o painel e a vitrine de produtos funcionem.
