import { internetTariffs } from '../../lib/data';
// Full internet tariff list for the Finder when a town page visitor switches to another place.
export const GET = () => new Response(JSON.stringify(internetTariffs), { headers: { 'Content-Type': 'application/json' } });
