# 📖 Leitura Biônica

Extensão para Chrome que torna a leitura na web mais fácil para pessoas com **TDAH** e para quem se distrai lendo textos longos, como **documentações técnicas**.

Ela junta várias ferramentas de foco num só lugar: leitura biônica, régua de leitura, foco no parágrafo, progresso de leitura e um timer de foco.

---

## ✨ Funcionalidades

| Ferramenta | O que faz |
|---|---|
| **Leitura biônica** | Coloca em negrito o início de cada palavra para guiar os olhos. A intensidade é ajustável e tem prévia no popup. |
| **Régua de leitura** | Escurece a tela, deixando visível só uma faixa que acompanha o mouse. A altura é ajustável. |
| **Foco no parágrafo** | Apaga o resto da página e destaca só o parágrafo atual. Navegue com `Alt + ↑ / ↓`. |
| **Espaçamento confortável** | Aumenta o espaço entre linhas, letras e palavras. |
| **Progresso e tempo restante** | Barra no topo da página e um aviso como "40% · ~6 min restantes". |
| **Pausar animações** | Para animações, transições e vídeos que tocam sozinhos. |
| **Timer de foco** | Blocos de 15, 25 ou 45 minutos, com contagem no ícone e aviso na hora da pausa. |
| **Ativar sempre neste site** | Liga o modo leitura automaticamente nos sites que você lê com frequência. |

### Pensada para documentação

- Blocos de código (`code`, `pre`, `kbd`) **nunca são alterados**, então dá para copiar os comandos normalmente.
- Funciona em sites que carregam conteúdo aos poucos (React, Vue, Docusaurus, VitePress etc.).
- Processa páginas grandes em partes, sem travar o navegador.
- Funciona com acentos e caracteres do português (ç, ã, é...).
- Desligar restaura o texto original da página.

---

## ⌨️ Atalhos

| Atalho | Ação |
|---|---|
| `Alt + Shift + L` | Liga/desliga o modo leitura na página |
| `Alt + Shift + R` | Liga/desliga a régua de leitura |
| `Alt + Shift + F` | Liga/desliga o foco no parágrafo |
| `Alt + ↑ / ↓` | Vai para o parágrafo anterior/próximo (com o foco ligado) |

Para trocar os atalhos, acesse `chrome://extensions/shortcuts`.

---

## 🚀 Instalação

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` no Chrome.
3. Ative o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta que contém o arquivo `manifest.json`.
6. Fixe o ícone na barra de ferramentas para ter acesso rápido.

> Funciona também no Edge, Brave, Opera e outros navegadores baseados no Chromium.

---

## 🧭 Como usar

1. Abra a página que você quer ler.
2. Clique no ícone da extensão.
3. Ligue o **Modo leitura** e escolha as ferramentas que ajudam você.
4. Se quiser, marque **Ativar sempre neste site**.
5. Comece um **timer de foco** e leia sem pressa. 🙂

As preferências ficam salvas e são sincronizadas com a sua conta do Chrome.

---

## 📁 Estrutura

```
├── manifest.json   # Configuração da extensão (Manifest V3)
├── popup.html      # Interface do popup
├── popup.js        # Lógica do popup e configurações
├── content.js      # Ferramentas aplicadas na página
├── content.css     # Estilos das ferramentas na página
├── background.js   # Atalhos de teclado e timer de foco
└── icon16/48/128.png
```

---

## 🔒 Permissões

| Permissão | Para quê |
|---|---|
| `storage` | Salvar suas preferências e os sites com ativação automática |
| `activeTab` / `scripting` | Aplicar as ferramentas em abas que já estavam abertas antes da instalação |
| `alarms` | Contar o tempo do timer de foco |
| `notifications` | Avisar quando o bloco de foco termina |
| Acesso aos sites | Aplicar as ferramentas nas páginas que você lê |

A extensão **não coleta nem envia dados**. Tudo roda localmente no seu navegador.

---

## ⚠️ Limitações

- O Chrome não permite extensões em páginas `chrome://` nem na Chrome Web Store.
- Em PDFs abertos no visualizador do navegador, as ferramentas não funcionam.
- Em alguns sites muito dinâmicos, um texto atualizado depois de aplicada a leitura biônica pode precisar que você desligue e ligue de novo.

---

## 💜 Sobre

Criada para ajudar pessoas com TDAH a manter o foco durante a leitura, especialmente de documentações técnicas. Sugestões e contribuições são bem-vindas!
