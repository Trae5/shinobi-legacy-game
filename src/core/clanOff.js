// Bug hunt 2 / Trae Nov 10 11:49 PM: owner can take a clan off the roll wheel (and pause its quest line) for everyone, then put it back.
// The list lives in the game server's status (/api/status -> disabledClans), set from God Mode -> Server -> Clans. Pure state, no DOM.
// No status (offline / old server) = nothing is off = the old behaviour. Owned clans and saved progress are never touched.
export const CLAN_OFF = new Set();
export const clanOff = (id) => !!id && CLAN_OFF.has(id);
export function setClanOff(list) { CLAN_OFF.clear(); if (Array.isArray(list)) for (const id of list) if (typeof id === 'string') CLAN_OFF.add(id); }
