import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { APIProvider, AdvancedMarker, Map } from '@vis.gl/react-google-maps';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '../theme/theme';

const MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 };

export interface PickedLocation {
  lat: number;
  lng: number;
  mapsUrl: string;
}

interface LocationMapPickerProps {
  value: PickedLocation | null;
  onChange: (loc: PickedLocation) => void;
}

export const LocationMapPicker: React.FC<LocationMapPickerProps> = ({
  value,
  onChange,
}) => {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [center, setCenter] = useState<{ lat: number; lng: number }>(
    value ? { lat: value.lat, lng: value.lng } : DEFAULT_CENTER
  );
  const [zoom, setZoom] = useState<number>(value ? 16 : 5);

  const selectPoint = (lat: number, lng: number) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));
    const mapsUrl = `https://maps.google.com/?q=${roundedLat},${roundedLng}`;
    setCenter({ lat: roundedLat, lng: roundedLng });
    setZoom(16);
    setError(null);
    onChange({ lat: roundedLat, lng: roundedLng, mapsUrl });
  };

  const handleUseCurrentLocation = () => {
    setError(null);
    if (
      Platform.OS !== 'web' ||
      typeof navigator === 'undefined' ||
      !navigator.geolocation
    ) {
      setError('GPS location is available in your phone browser (Chrome / Safari).');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        selectPoint(pos.coords.latitude, pos.coords.longitude);
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === 1) {
          setError('Location permission denied. Allow location access or tap on the map.');
        } else {
          setError('Could not fetch GPS location. Please tap your spot on the map.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Pin Doorstep on Map</Text>
          <Text style={styles.subLabel}>
            Tap on the map or use GPS so our team reaches accurately
          </Text>
        </View>
        <Pressable
          onPress={handleUseCurrentLocation}
          disabled={locating}
          style={styles.gpsBtn}
        >
          {locating ? (
            <ActivityIndicator size="small" color={COLORS.textOnGold} />
          ) : (
            <Ionicons name="locate" size={15} color={COLORS.textOnGold} />
          )}
          <Text style={styles.gpsBtnText}>
            {locating ? 'Locating...' : 'Use GPS'}
          </Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBanner} accessibilityRole="alert">
          <Ionicons name="alert-circle" size={15} color={COLORS.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {Platform.OS === 'web' && MAPS_API_KEY ? (
        <View style={styles.mapFrame}>
          <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
            <Map
              style={{ width: '100%', height: '100%' }}
              center={center}
              zoom={zoom}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              disableDefaultUI={false}
              streetViewControl={false}
              mapTypeControl={false}
              internalUsageAttributionIds={['gmp_git_agentskills_v1']}
              onCameraChanged={(ev) => {
                setCenter(ev.detail.center);
                setZoom(ev.detail.zoom);
              }}
              onClick={(ev) => {
                if (ev.detail.latLng) {
                  selectPoint(ev.detail.latLng.lat, ev.detail.latLng.lng);
                }
              }}
            >
              {value && (
                <AdvancedMarker
                  position={{ lat: value.lat, lng: value.lng }}
                  draggable
                  onDragEnd={(ev) => {
                    if (ev.latLng) {
                      selectPoint(ev.latLng.lat(), ev.latLng.lng());
                    }
                  }}
                />
              )}
            </Map>
          </APIProvider>
        </View>
      ) : (
        <View style={styles.fallbackBox}>
          <Ionicons name="map-outline" size={26} color={COLORS.gold} />
          <Text style={styles.fallbackText}>
            Interactive Google Map loads on the live website. Enter your address above or tap Use GPS.
          </Text>
        </View>
      )}

      {value && (
        <View style={styles.coordsRow}>
          <Ionicons name="location" size={15} color={COLORS.goldLight} />
          <Text style={styles.coordsText} numberOfLines={1}>
            Pin saved: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </Text>
          <Pressable
            onPress={() => {
              if (Platform.OS === 'web' && typeof window !== 'undefined') {
                window.open(value.mapsUrl, '_blank', 'noopener,noreferrer');
              } else {
                Linking.openURL(value.mapsUrl).catch(() => {});
              }
            }}
            style={styles.openLink}
          >
            <Text style={styles.openLinkText}>Open</Text>
            <Ionicons name="open-outline" size={12} color={COLORS.goldLight} />
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 9,
  },
  label: {
    fontFamily: FONTS.body,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  subLabel: {
    fontFamily: FONTS.body,
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.goldLight,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  gpsBtnText: {
    fontFamily: FONTS.body,
    color: COLORS.textOnGold,
    fontSize: 11.5,
    fontWeight: '800',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: 'rgba(255, 90, 95, 0.35)',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 11.5,
    lineHeight: 16,
  },
  mapFrame: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.goldBorderStrong,
    backgroundColor: '#12110E',
  },
  fallbackBox: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    backgroundColor: COLORS.card,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  fallbackText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.goldMuted,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginTop: 8,
  },
  coordsText: {
    flex: 1,
    color: COLORS.goldLight,
    fontSize: 11.5,
    fontWeight: '700',
  },
  openLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  openLinkText: {
    color: COLORS.goldBright,
    fontSize: 11.5,
    fontWeight: '700',
  },
});
