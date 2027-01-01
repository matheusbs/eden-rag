# Rag Quests Track

Checklist de missões e farm de Ragnarök Online LATAM, para iOS, Android e web, feito com Expo.

- **Grupo do Éden, Além do Limite e Evento de Evolução:** marque as missões cumpridas e veja a EXP somada, com manual, bônus do servidor e biscoiteira. O bônus e o nível final valem para todas as listas juntas.
- **Cavernas Ilusionais:** missões da Agência Ilusional e as diárias de cada caverna.
- **Instâncias:** registre cada ida, veja quando ela volta e quantas moedas rende na Liga dos Desbravadores.
- **Personagens:** até 20, cada um com as próprias marcações. Informe nível e classe para ver só o que está liberado.
- **Idiomas:** português, inglês e espanhol. Começa no idioma do aparelho e pode ser trocado na tela.
- As diárias zeram às 4h (horário de Brasília). O nível e a classe continuam salvos.

Tudo fica salvo só no aparelho. Não há login, servidor nem coleta de dados. Os dados do jogo vêm do [bROWiki](https://browiki.org), e os nomes em inglês e espanhol, do [RagnaPlace](https://ragnaplace.com).

## Rodar

Precisa do Node 22 ou mais novo.

```sh
npm ci
npm run web       # ou: npm run android, npm run ios
```

| Comando             | O que faz                                           |
| ------------------- | --------------------------------------------------- |
| `npm run formatar`  | Formata o código com o Prettier                     |
| `npm run lint`      | Regras de código, sem tolerar avisos                |
| `npm run tipos`     | Confere os tipos                                    |
| `npm test`          | Testes unitários                                    |
| `npm run build:web` | Gera o site em `dist/`, com a política de segurança |

## Organização

- `src/dados`: missões, instâncias, Liga e classes.
- `src/dominio`: regras do jogo em funções puras. O horário sempre entra como parâmetro.
- `src/estado`: leitura e gravação no aparelho.
- `src/componentes`: telas.
- `src/idioma`: traduções. O texto em português é a chave: `t('Desfazer')` para a tela e `traduzirNome('Fabre')` para nomes do jogo.

## Publicação

Cada envio para a `main` passa por formatação, lint, tipos, testes, auditoria das dependências do app e geração do site. Só se tudo passar, o site vai para o GitHub Pages.

Na primeira vez, em **Settings > Pages > Source**, escolha **GitHub Actions**.
