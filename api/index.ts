// Função da Vercel que atende todo /api/* (o vercel.json redireciona
// para cá). Só repassa para o servidor: a lógica fica em server/.
import { tratarRequisicao } from '../server/http/tratar';

export const GET = (req: Request) => tratarRequisicao(req);
export const POST = (req: Request) => tratarRequisicao(req);
export const PATCH = (req: Request) => tratarRequisicao(req);
export const DELETE = (req: Request) => tratarRequisicao(req);
