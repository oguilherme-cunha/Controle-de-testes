// Servidor local da API para desenvolvimento (npm run dev).
// Converte a requisição do Node em Request/Response, como na Vercel.
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { tratarRequisicao } from './http/tratar';

const PORTA = Number(process.env['PORTA_API'] ?? 3000);

createServer(async (req, res) => {
  const temCorpo = req.method !== 'GET' && req.method !== 'HEAD';
  const request = new Request(`http://localhost:${PORTA}${req.url}`, {
    method: req.method,
    headers: req.headers as Record<string, string>,
    body: temCorpo ? (Readable.toWeb(req) as ReadableStream) : undefined,
    duplex: 'half',
  } as RequestInit);

  const resposta = await tratarRequisicao(request);
  res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
  res.end(Buffer.from(await resposta.arrayBuffer()));
  console.log(`${req.method} ${req.url} -> ${resposta.status}`);
}).listen(PORTA, () => console.log(`API em http://localhost:${PORTA}/api`));
