/**
 * Native (iOS/Android): react-native-maps — kept in .native.tsx so Metro does not
 * pull react-native-maps (and ./MapLocalTile) into the web bundle.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';

import {
  parseReportCoords,
  type ReportLocationMapProps,
  type StaffReportLocationMapProps,
} from './reportLocationGeo';

export type { ReportLocationMapProps, StaffReportLocationMapProps } from './reportLocationGeo';
export { parseReportCoords } from './reportLocationGeo';

const DELTA = 0.008;
const PREVIEW_HEIGHT = 140;

type MapVariant = 'preview' | 'edit' | 'view';

type MapBodyProps = {
  latitude: number;
  longitude: number;
  height: number;
  variant: MapVariant;
  onCoordinateChange?: (lat: number, lng: number) => void;
};

function LocationMapBody({
  latitude,
  longitude,
  height,
  variant,
  onCoordinateChange,
}: MapBodyProps) {
  const mapRef = useRef<MapView>(null);
  const skipNextAnimate = useRef(false);

  const region: Region = {
    latitude,
    longitude,
    latitudeDelta: DELTA,
    longitudeDelta: DELTA,
  };

  useEffect(() => {
    if (skipNextAnimate.current) {
      skipNextAnimate.current = false;
      return;
    }
    mapRef.current?.animateToRegion(region, 350);
  }, [latitude, longitude]);

  const isPreview = variant === 'preview';
  const canPanZoom = variant !== 'preview';
  const canDrag = variant === 'edit';

  const onDragEnd = useCallback(
    (e: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) => {
      if (!canDrag || !onCoordinateChange) return;
      const { latitude: lat, longitude: lng } = e.nativeEvent.coordinate;
      skipNextAnimate.current = true;
      onCoordinateChange(lat, lng);
    },
    [canDrag, onCoordinateChange]
  );

  return (
    <MapView
      ref={mapRef}
      style={{ width: '100%', height }}
      pointerEvents={isPreview ? 'none' : 'auto'}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      initialRegion={region}
      rotateEnabled={canPanZoom}
      pitchEnabled={false}
      scrollEnabled={canPanZoom}
      zoomEnabled={canPanZoom}
      showsUserLocation={variant === 'edit' && Platform.OS === 'android'}
      showsMyLocationButton={variant === 'edit' && Platform.OS === 'android'}
      loadingEnabled
    >
      <Marker
        coordinate={{ latitude, longitude }}
        draggable={canDrag}
        onDragEnd={canDrag ? onDragEnd : undefined}
        title="Report location"
        description={
          variant === 'edit' ? 'Drag to adjust' : variant === 'view' ? 'Citizen report location' : undefined
        }
      />
    </MapView>
  );
}

export function ReportLocationMap({
  latitude,
  longitude,
  readOnly = false,
  onCoordinateChange,
}: ReportLocationMapProps) {
  const [expanded, setExpanded] = useState(false);
  const insets = useSafeAreaInsets();
  const win = Dimensions.get('window');
  const fullMapHeight = win.height - insets.top - insets.bottom - 56;

  if (!readOnly && !onCoordinateChange) {
    throw new Error('ReportLocationMap: onCoordinateChange is required when readOnly is false');
  }

  const handleCoord = onCoordinateChange ?? (() => {});

  const fullVariant: MapVariant = readOnly ? 'view' : 'edit';

  return (
    <>
      <Pressable
        onPress={() => setExpanded(true)}
        style={({ pressed }) => [S.previewOuter, pressed && S.previewPressed]}
        accessibilityRole="button"
        accessibilityLabel="Expand map"
      >
        <View style={S.previewClip}>
          <LocationMapBody
            latitude={latitude}
            longitude={longitude}
            height={PREVIEW_HEIGHT}
            variant="preview"
            onCoordinateChange={handleCoord}
          />
          <View style={S.previewOverlay} pointerEvents="none">
            <View style={S.previewChip}>
              <Ionicons name="expand" size={16} color="#1A2E4A" />
              <Text style={S.previewChipText}>Tap to open map</Text>
            </View>
          </View>
        </View>
        <Text style={S.hintBelow}>
          {readOnly ? 'Preview — tap to view full map' : 'Preview — open to move the pin'}
        </Text>
      </Pressable>

      <Modal
        visible={expanded}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setExpanded(false)}
        statusBarTranslucent
      >
        <View style={[S.modalRoot, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <View style={S.modalHeader}>
            <Pressable
              onPress={() => setExpanded(false)}
              style={({ pressed }) => [S.closeBtn, pressed && { opacity: 0.7 }]}
              hitSlop={12}
            >
              <Ionicons name="close" size={28} color="#1A2E4A" />
            </Pressable>
            <Text style={S.modalTitle}>{readOnly ? 'Report location' : 'Set location'}</Text>
            <View style={{ width: 44 }} />
          </View>
          <View style={{ height: fullMapHeight, borderRadius: 12, overflow: 'hidden' }}>
            <LocationMapBody
              latitude={latitude}
              longitude={longitude}
              height={fullMapHeight}
              variant={fullVariant}
              onCoordinateChange={readOnly ? undefined : handleCoord}
            />
          </View>
          <Text style={S.modalHint}>
            {readOnly
              ? 'Pan and zoom to inspect. Pin shows where the citizen reported the issue.'
              : 'Drag the pin to match where the issue is, then close.'}
          </Text>
        </View>
      </Modal>
    </>
  );
}

const S = StyleSheet.create({
  previewOuter: {
    marginBottom: 12,
  },
  previewPressed: {
    opacity: 0.95,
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
  modalRoot: {
    flex: 1,
    backgroundColor: '#F0F2F5',
    paddingHorizontal: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  closeBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1A2E4A',
  },
  modalHint: {
    fontSize: 13,
    color: '#6B7A96',
    marginTop: 14,
    textAlign: 'center',
    lineHeight: 20,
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

  if (geoBusy && !direct) {
    return (
      <View style={S.staffLoadingWrap}>
        <ActivityIndicator size="large" color="#4BB8E8" />
        <Text style={S.staffLoadingText}>Loading map…</Text>
      </View>
    );
  }

  if (resolved) {
    return <ReportLocationMap readOnly latitude={resolved.lat} longitude={resolved.lng} />;
  }

  const addr = address?.trim();
  if (!addr) return null;

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;

  return (
    <Pressable
      onPress={() => Linking.openURL(mapsUrl)}
      style={({ pressed }) => [S.staffMapsFallbackOuter, pressed && { opacity: 0.92 }]}
      accessibilityRole="button"
      accessibilityLabel="Open address in Maps"
    >
      <View style={S.previewClip}>
        <View style={S.staffMapsFallbackInner}>
          <Ionicons name="map-outline" size={40} color="#8AACC8" />
          <Text style={S.staffMapsFallbackText}>Could not show in-app map</Text>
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
