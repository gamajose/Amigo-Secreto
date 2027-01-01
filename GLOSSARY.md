# Amigo-Secreto — Glossário de Domínio

Linguagem ubíqua do aplicativo de sorteio **Amigo-Secreto**. Mantém termos consistentes em código, schemas Prisma, testes e UI.

## Termos

**Organizer**:
Pessoa autenticada por e-mail e senha que cria, configura e dispara o sorteio de um **Event**.
_Avoid_: Admin, Host

**Event**:
Uma edição de amigo secreto identificada por `slug`, com `mode` (`TRADICIONAL` etc.), `status` (`OPEN` -> sorteado), orçamento (`minBudget`/`maxBudget`) e `drawVersion`.
_Avoid_: Grupo, Sala, Sorteio (use **Draw** para o ato de sortear)

**Event Group**:
Subgrupo opcional dentro de um **Event** (`grouped = true`) usado para organizar famílias/setores e aplicar regras de exclusão.
_Avoid_: Time, Turma

**Participant**:
Pessoa inscrita em um **Event**, identificada de forma privada por `magicToken` (link direto) ou `pin`/telefone/CPF mascarado (`cpfHash`/`cpfLast4`).
_Avoid_: Usuário, Membro, Convidado

**Encrypted Match**:
Identificador do **Participant** sorteado armazenado cifrado (`encryptedMatch`) até o momento da revelação (`revealedAt`).
_Avoid_: Par, Resultado em texto puro

**Exclusion**:
Regra direcionada (`giverId` -> `blockedReceiverId`) que impede um **Participant** específico de tirar outro no sorteio do **Event**.
_Avoid_: Bloqueio genérico, Restrição vaga

**Wishlist Item**:
Sugestão de presente cadastrada por um **Participant** com prioridade e estimativa de preço.
_Avoid_: Produto, Pedido
