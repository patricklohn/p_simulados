import { ok, route } from '@server/http';
import { SimuladoService } from '@server/services/simulado';

/** Simulados disponíveis (público: a tela de cadastro mostra a lista para escolher). */
export const GET = route(async () => ok(await SimuladoService.catalog()));
