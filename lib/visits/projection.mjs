/**
 * The map's projection, shared by the build script and the page: Miller, cropped
 * to the inhabited latitudes so the map isn't mostly ice.
 */
const NORTH = 84;
const SOUTH = -56;
export const MAP_WIDTH = 1000;

const radians = (degrees) => (degrees * Math.PI) / 180;
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * radians(lat)));
const k = MAP_WIDTH / (2 * Math.PI);
const top = miller(NORTH);
export const MAP_HEIGHT = Math.round((top - miller(SOUTH)) * k);

/** [x, y] on the map for a longitude and latitude. */
export function project(lon, lat) {
  const clamped = Math.max(SOUTH, Math.min(NORTH, lat));
  return [((lon + 180) / 360) * MAP_WIDTH, (top - miller(clamped)) * k];
}
