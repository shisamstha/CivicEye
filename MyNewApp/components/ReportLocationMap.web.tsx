/**
 * Web: no react-native-maps — avoids Metro resolving MapLocalTile and other native-only files.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import {
  parseReportCoords,
  type ReportLocationMapProps,
  type StaffReportLocationMapProps,
} from './reportLocationGeo';

export type { ReportLocationMapProps, StaffReportLocationMapProps } from './reportLocationGeo';
export { parseReportCoords } from './reportLocationGeo';

const PREVIEW_HEIGHT = 140;

const S = StyleSheet.create({
  webFallback: {
    height: 120,
    borderRadius: 14,
    backgroundColor: '#E8ECF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    padding: 16,
  },
  webFallbackText: {
    fontSize: 13,
    color: '#6B7A96',
    textAlign: 'center',
  },
  staffLoadingWrap: {
    height: PREVIEW_HEIGHT,
    borderRadius: 14,
    backgroundColor: '#E8ECF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  staffLoadingText: {
    marginTop: 8,
    fontSize: 12,
    color: '#6B7A96',
    fontWeight: '600',
  },
  previewClip: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#E8ECF0',
    position: 'relative',
  },
  previewOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(26,46,74,0.12)',
  },
  previewChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A2E4A',
  },
  hintBelow: {
    fontSize: 11,
    color: '#6B7A96',
    marginTop: 8,
    textAlign: 'center',
  },
  staffMapsFallbackOuter: {
    marginBottom: 12,
  },
  staffMapsFallbackInner: {
    height: PREVIEW_HEIGHT,
    borderRadius: 14,
    backgroundColor: '#E8ECF0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(26,46,74,0.08)',
  },
  staffMapsFallbackText: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: '700',
    color: '#1A2E4A',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  staffMapsFallbackHint: {
    marginTop: 4,
    fontSize: 11,
    color: '#6B7A96',
    textAlign: 'center',
  },
});

export function ReportLocationMap({
  latitude: _lat,
  longitude: _lng,
  readOnly = false,
  onCoordinateChange,
}: ReportLocationMapProps) {
  if (!readOnly && !onCoordinateChange) {
    throw new Error('ReportLocationMap: onCoordinateChange is required when readOnly is false');
  }
  return (
    <View style={S.webFallback}>
      <Text style={S.webFallbackText}>Map is available in the iOS or Android app.</Text>
    </View>
  );
}

export function StaffReportLocationMap({
  latitude,
  longitude,
  address,
}: StaffReportLocationMapProps) {
  const direct = useMemo(() => parseReportCoords(latitude, longitude), [latitude, longitude]);
  const [geocoded, setGeocoded] = useState<{ lat: number; lng: number } | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);

  useEffect(() => {
    if (direct) return;
    const addr = address?.trim();
    if (!addr) {
      setGeocoded(null);
      setGeoBusy(false);
      return;
    }
    let cancelled = false;
    setGeocoded(null);
    setGeoBusy(true);
    Location.geocodeAsync(addr)
      .then((results) => {
        if (cancelled) return;
        if (results?.length) {
          setGeocoded({ lat: results[0].latitude, lng: results[0].longitude });
        } else {
          setGeocoded(null);
        }
      })
      .catch(() => {
        if (!cancelled) setGeocoded(null);
      })
      .finally(() => {
        if (!cancelled) setGeoBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [direct, address]);

  const resolved = direct ?? geocoded;

  const openMaps = (q: string) => {
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`);
  };

  if (geoBusy && !direct) {
    return (
      <View style={S.staffLoadingWrap}>
        <ActivityIndicator size="large" color="#4BB8E8" />
        <Text style={S.staffLoadingText}>Loading map…</Text>
      </View>
    );
  }

  if (resolved) {
    return (
      <Pressable
        onPress={() => openMaps(`${resolved.lat},${resolved.lng}`)}
        style={({ pressed }) => [S.staffMapsFallbackOuter, pressed && { opacity: 0.92 }]}
        accessibilityRole="button"
        accessibilityLabel="Open location in Google Maps"
      >
        <View style={S.previewClip}>
          <View style={S.staffMapsFallbackInner}>
            <Ionicons name="map-outline" size={40} color="#8AACC8" />
            <Text style={S.staffMapsFallbackText}>In-app map on mobile only</Text>
            <Text style={S.staffMapsFallbackHint}>Tap to open this location in Google Maps</Text>
          </View>
          <View style={S.previewOverlay} pointerEvents="none">
            <View style={S.previewChip}>
              <Ionicons name="open-outline" size={16} color="#1A2E4A" />
              <Text style={S.previewChipText}>Open in Maps</Text>
            </View>
          </View>
        </View>
        <Text style={S.hintBelow}>Preview — tap to view in Google Maps (web)</Text>
      </Pressable>
    );
  }

  const addr = address?.trim();
  if (!addr) return null;

  return (
    <Pressable
      onPress={() => openMaps(addr)}
      style={({ pressed }) => [S.staffMapsFallbackOuter, pressed && { opacity: 0.92 }]}
      accessibilityRole="button"
      accessibilityLabel="Open address in Maps"
    >
      <View style={S.previewClip}>
        <View style={S.staffMapsFallbackInner}>
          <Ionicons name="map-outline" size={40} color="#8AACC8" />
          <Text style={S.staffMapsFallbackText}>Could not place on map</Text>
          <Text style={S.staffMapsFallbackHint}>Tap to open in Google Maps</Text>
        </View>
        <View style={S.previewOverlay} pointerEvents="none">
          <View style={S.previewChip}>
            <Ionicons name="open-outline" size={16} color="#1A2E4A" />
            <Text style={S.previewChipText}>Open in Maps</Text>
          </View>
        </View>
      </View>
      <Text style={S.hintBelow}>Address only — tap the preview to view in Maps</Text>
    </Pressable>
  );
}
