// WGS84 latitude/longitude → UTM → MGRS (Military Grid Reference System), used at build
// time for the route map. Valid for Finland (UTM zones 34–36); the Norway/Svalbard zone
// exceptions are not handled.

const a = 6378137;
const f = 1 / 298.257223563;
const k0 = 0.9996;
const e2 = f * (2 - f);
const ep2 = e2 / (1 - e2);

export type Utm = { zone: number; easting: number; northing: number };

/** Latitude/longitude (degrees) to UTM. Northern hemisphere only. */
export function toUtm(lat: number, lon: number, zone = Math.floor((lon + 180) / 6) + 1): Utm {
  const phi = (lat * Math.PI) / 180;
  const lambda0 = (((zone - 1) * 6 - 180 + 3) * Math.PI) / 180;
  const lambda = (lon * Math.PI) / 180;

  const sin = Math.sin(phi);
  const cos = Math.cos(phi);
  const N = a / Math.sqrt(1 - e2 * sin * sin);
  const T = Math.tan(phi) ** 2;
  const C = ep2 * cos * cos;
  const A = (lambda - lambda0) * cos;
  const e4 = e2 * e2;
  const e6 = e4 * e2;
  const M =
    a *
    ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
      ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
      ((35 * e6) / 3072) * Math.sin(6 * phi));

  const easting =
    k0 * N * (A + ((1 - T + C) * A ** 3) / 6 + ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120) + 500000;
  const northing =
    k0 *
    (M +
      N *
        Math.tan(phi) *
        ((A * A) / 2 + ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 + ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720));
  return { zone, easting, northing };
}

/** MGRS reference, e.g. "35V NK 1234 5678". `digits` per axis: 4 = 10 m, 5 = 1 m. */
export function toMgrs(lat: number, lon: number, digits = 4): string {
  const { zone, easting, northing } = toUtm(lat, lon);
  const band = 'CDEFGHJKLMNPQRSTUVWX'[Math.floor((lat + 80) / 8)];

  // 100 km square: column letters repeat every 3 zones, row letters every 2
  const set = zone % 6 || 6;
  const columns = ['ABCDEFGH', 'JKLMNPQR', 'STUVWXYZ'][(set - 1) % 3];
  const rows = 'ABCDEFGHJKLMNPQRSTUV';
  const col = columns[Math.floor(easting / 100000) - 1];
  const row = rows[(Math.floor(northing / 100000) + (set % 2 === 0 ? 5 : 0)) % 20];

  const part = (v: number) =>
    Math.floor((v % 100000) / 10 ** (5 - digits))
      .toString()
      .padStart(digits, '0');
  return `${zone}${band} ${col}${row} ${part(easting)} ${part(northing)}`;
}
