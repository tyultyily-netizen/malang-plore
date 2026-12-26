import { LatLngLiteral } from '../types';

export interface MalangArea {
  id: string;
  label: string;
  center: LatLngLiteral;
  radiusMeters: number;
  searchSuffix: string;
}

export const MALANG_AREAS: MalangArea[] = [
  {
    id: 'malang-city',
    label: 'Malang City',
    center: { lat: -7.9778, lng: 112.6341 },
    radiusMeters: 9000,
    searchSuffix: 'Malang City East Java',
  },
  {
    id: 'klojen',
    label: 'Kayutangan & Klojen',
    center: { lat: -7.9818, lng: 112.6301 },
    radiusMeters: 3500,
    searchSuffix: 'Klojen Kayutangan Malang',
  },
  {
    id: 'lowokwaru',
    label: 'Lowokwaru & Soekarno-Hatta',
    center: { lat: -7.9467, lng: 112.6157 },
    radiusMeters: 4500,
    searchSuffix: 'Lowokwaru Malang',
  },
  {
    id: 'batu',
    label: 'Batu Highlands',
    center: { lat: -7.8671, lng: 112.5239 },
    radiusMeters: 8000,
    searchSuffix: 'Batu East Java',
  },
  {
    id: 'dau',
    label: 'Dau & Pujon',
    center: { lat: -7.9163, lng: 112.5594 },
    radiusMeters: 7000,
    searchSuffix: 'Dau Malang',
  },
  {
    id: 'tumpang',
    label: 'Tumpang & Bromo Gate',
    center: { lat: -8.0079, lng: 112.7654 },
    radiusMeters: 12000,
    searchSuffix: 'Tumpang Malang East Java',
  },
];

export const DEFAULT_CENTER: LatLngLiteral = { lat: -7.9778, lng: 112.6341 };

export function haversineKm(a: LatLngLiteral, b: LatLngLiteral): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function bearingDegrees(from: LatLngLiteral, to: LatLngLiteral): number {
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function cardinalDirection(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}
