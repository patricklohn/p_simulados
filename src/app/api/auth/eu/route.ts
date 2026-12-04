import { ok, route } from '@server/http';
import { AuthService } from '@server/services/auth';

/** Usuário autenticado, com os simulados que pediu (e o status de cada um) e o último usado. */
export const GET = route(async (request) => ok(await AuthService.me(request)));
