# API de Compras

API REST em JavaScript com Express para cadastrar usuários, autenticar com JWT, consultar o catálogo e registrar compras. Cada compra pertence ao usuário autenticado e contém os produtos, as quantidades, os preços unitários e o total calculado no servidor. Os valores são expressos em centavos de real.

## Instalação

Requisitos: Node.js 22 ou superior e npm. O banco de dados em memória é criado ao iniciar a aplicação.

```bash
npm ci
npm start
```

Por padrão, o servidor escuta em `127.0.0.1:3000`. Use `HOST` e `PORT` para configurar o endereço. Defina `JWT_SECRET` com um segredo aleatório próprio caso precise configurar a chave de assinatura. Sem essa variável, a aplicação gera uma chave aleatória ao iniciar.

## Endpoints

| Método | Rota | Autenticação | Entrada e resposta |
| --- | --- | --- | --- |
| GET | `/health` | Pública | Retorna `{"status":"ok"}` com `200` após a inicialização. |
| POST | `/usuarios` | Pública | Recebe `name`, `email` e `password`. Retorna o usuário com `201`. |
| POST | `/login` | Pública | Recebe `email` e `password`. Retorna o token com `200`. |
| GET | `/produtos` | JWT | Retorna o catálogo com `200`. |
| POST | `/compras` | JWT | Recebe `items`, com `productId` e `quantity` em cada item. Retorna a compra com `201`. |

Envie JSON com `Content-Type: application/json` nas requisições POST. A senha aceita de 8 a 128 caracteres. O token dura uma hora e deve ser enviado no cabeçalho `Authorization: Bearer <token>`. Cada compra aceita de 1 a 100 produtos distintos, com quantidade inteira de 1 a 1000 por produto.

Para experimentar no Swagger UI, execute `POST /login` com um usuário de teste. Copie o campo `token` da resposta, clique em **Authorize**, cole o token e execute `GET /produtos` ou `POST /compras`.

Exemplo de corpo para uma compra de R$ 15,98.

```json
{
  "items": [
    { "productId": "arroz", "quantity": 2 }
  ]
}
```

## Dados de teste

| Usuário | E-mail | Senha | Compra inicial |
| --- | --- | --- | --- |
| Ana | `ana@example.com` | `Compras123!` | 2 arrozes e 1 feijão, R$ 25,47 |
| Bruno | `bruno@example.com` | `Compras456!` | 3 leites, R$ 15,87 |

| ID | Produto | Preço |
| --- | --- | --- |
| `arroz` | Arroz 1 kg | R$ 7,99 |
| `feijao` | Feijão 1 kg | R$ 9,49 |
| `leite` | Leite integral 1 L | R$ 5,29 |

## URLs importantes

- [Verificação de saúde](http://localhost:3000/health)
- [Swagger UI](http://localhost:3000/docs/)
- [Especificação OpenAPI em JSON](http://localhost:3000/swagger.json)

## Testes automatizados e CI

Com a API iniciada por `npm start`, execute `npm test` em outro terminal. A suíte usa a instância local na porta 3000 por padrão. Use `API_BASE_URL` se precisar apontar os testes para outra instância de teste.

A pipeline do GitHub Actions instala as dependências com `npm ci`, inicia a API e consulta `/health` a cada segundo até receber sucesso. Em seguida, executa `npm test`. O check **Testes automatizados da API** precisa passar para que o GitHub permita o merge de um pull request na `main`.

A execução de referência na `main` teve cinco testes aprovados, zero falhas e zero ignorados. [Resultado no GitHub Actions](https://github.com/felipevargas-qa/compras/actions/runs/47455036662).

## Camadas e logs

O **Server** configura o Express e monta o router. Os **Controllers** registram as rotas e os verbos HTTP, tratam as entradas e retornam as respostas. Os **Middlewares** identificam requisições, verificam tokens e convertem erros. Os **Services** aplicam as regras de cadastro, login e compra. Os **Models** constroem os registros. Os **Repositories** armazenam os registros em coleções em memória.

Cada camada escreve eventos JSON na saída padrão, com horário, nível, camada e nome do evento. Use o cabeçalho `X-Request-Id` para localizar os eventos de uma mesma requisição. Eventos de falha incluem o código do erro. Os logs omitem senhas, tokens e corpos de requisição.

## Notas finais

O banco é recriado com os dados de teste a cada reinício. A operação de compra registra os itens e calcula o total. Pagamento e entrega ficam fora do fluxo desta API.
