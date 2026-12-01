export const toPoint = ({ lat, lng }) => ({ type: 'Point', coordinates: [lng, lat] });

export const toLatLng = (point) =>
  point?.coordinates?.length === 2 ? { lat: point.coordinates[1], lng: point.coordinates[0] } : null;

export const KG_PER_SERVING = 0.35; // planning assumption used for the impact dashboard
