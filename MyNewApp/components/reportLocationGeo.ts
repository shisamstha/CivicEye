/** Shared helpers/types for map components (no react-native-maps import). */

export function parseReportCoords(
  latitude: unknown,
  longitude: unknown
): { lat: number; lng: number } | null {
  const la = typeof latitude === 'number' ? latitude : latitude != null ? parseFloat(String(latitude)) : NaN;
  const lo = typeof longitude === 'number' ? longitude : longitude != null ? parseFloat(String(longitude)) : NaN;
  if (Number.isFinite(la) && Number.isFinite(lo)) return { lat: la, lng: lo };
  return null;
}

export type ReportLocationMapProps = {
  latitude: number;
  longitude: number;
  readOnly?: boolean;
  onCoordinateChange?: (lat: number, lng: number) => void;
};

export type StaffReportLocationMapProps = {
  latitude?: number | null;
  longitude?: number | null;
  address: string;
};
