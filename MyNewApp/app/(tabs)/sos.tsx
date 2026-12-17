/**
 * CivicEye — SOS / Emergency Contacts Screen
 * File: app/(tabs)/sos.tsx
 *
 * - Quick Emergency Hotlines: each button sends SOS alert WITH location
 *   to that specific department (police / fire / ambulance / disaster)
 * - Department Directory: tap "Call" to dial
 * - "Send Emergency Alert" section removed
 */

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, Platform,
  ScrollView, StatusBar, StyleSheet, Text,
  TouchableOpacity, View,
} from 'react-native';
import * as Location from 'expo-location';
import { submitSOSToDepartment } from '../../services/api';
import { confirmAlert, showAlert } from '../../utils/alert';

// ─── Design tokens (matching CivicEye palette) ────────────────────────────────
const C = {
  bg:          '#F0F2F5',
  white:       '#FFFFFF',
  navy:        '#1A2E4A',
  navyMid:     '#2C4A72',
  blue:        '#4BB8E8',
  blueDark:    '#3A90C4',
  blueLight:   '#E8F5FC',
  orange:      '#F5A623',
  orangeLight: '#FFF4E0',
  green:       '#27AE60',
  greenLight:  '#E8F8EE',
  red:         '#E53935',
  redLight:    '#FFEBEE',
  border:      '#E2E8F0',
  textMuted:   '#6B7A96',
  text:        '#1A2E4A',
  cardShadow:  'rgba(26,46,74,0.08)',
};

// ─── Data ─────────────────────────────────────────────────────────────────────
const HOTLINES = [
  { label: 'Police',    number: '100',  department: 'police',    icon: '🛡️', color: C.navy,   bg: C.blueLight,   border: C.blue,   textColor: C.navy },
  { label: 'Fire',      number: '101',  department: 'fire',      icon: '🔥', color: C.red,    bg: C.redLight,    border: C.red,    textColor: C.red  },
  { label: 'Ambulance', number: '102',  department: 'ambulance', icon: '🚑', color: C.green,  bg: C.greenLight,  border: C.green,  textColor: C.green },
  { label: 'Disaster',  number: '1149', department: 'disaster',  icon: '⚠️', color: C.orange, bg: C.orangeLight, border: C.orange, textColor: C.orange },
];

const DEPARTMENTS = [
  { name: 'Rescue Police',               numbers: ['100'],                      icon: '🚔', color: C.navy    },
  { name: 'Fire Department',             numbers: ['101'],                      icon: '🚒', color: C.red     },
  { name: 'Ambulance / EMS',             numbers: ['102'],                      icon: '🚑', color: C.green   },
  { name: 'Flood / Road Safety',         numbers: ['1155'],                     icon: '🌊', color: C.blueDark},
  { name: 'Nepal Water Supply Corp',     numbers: ['01-4262205'],               icon: '💧', color: C.blue    },
  { name: 'Waste Management',            numbers: ['5533305', '5544404'],       icon: '♻️', color: '#558B2F' },
  { name: 'Nepal Electricity Authority', numbers: ['01-4153014', '01-4153070'], icon: '⚡', color: C.orange  },
];

function callNumber(num: string) {
  Linking.openURL(`tel:${num}`).catch(() =>
    showAlert('Cannot open dialler', `Please call ${num} manually.`)
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SOSScreen() {
  const [coords,   setCoords]   = useState<{ lat: number; lng: number } | null>(null);
  const [locLabel, setLocLabel] = useState('');
  const [locating, setLocating] = useState(false);
  const [sending,  setSending]  = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLocating(true);
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          setCoords({ lat: loc.coords.latitude, lng: loc.coords.longitude });
          const geo = await Location.reverseGeocodeAsync({
            latitude: loc.coords.latitude, longitude: loc.coords.longitude,
          });
          if (geo[0]) {
            const g = geo[0];
            setLocLabel([g.street, g.district, g.city].filter(Boolean).join(', '));
          }
        }
      } catch { } finally { setLocating(false); }
    })();
  }, []);

  const handleHotlineSOS = (h: typeof HOTLINES[0]) => {
    confirmAlert(
      `${h.icon} Alert ${h.label}?`,
      `This sends an SOS alert with your GPS location to the ${h.label} department.\nTo call directly, dial ${h.number}.`,
      'Send Alert',
      () => doSend(h),
    );
  };

  const doSend = async (h: typeof HOTLINES[0]) => {
    setSending(h.department);
    try {
      const form = new FormData();
      form.append('title',       `SOS — ${h.label} Emergency`);
      form.append('description', `Emergency SOS alert to ${h.label} department`);
      form.append('location',    locLabel || 'Unknown location');
      form.append('department',  h.department);
      if (coords) {
        form.append('latitude',  String(coords.lat));
        form.append('longitude', String(coords.lng));
      }
      await submitSOSToDepartment(form);
      showAlert('✅ Alert Sent', `${h.label} department notified with your location.`);
    } catch (e: any) {
      showAlert('Failed', e.message || `Could not alert ${h.label}. Please dial ${h.number} directly.`);
    } finally { setSending(null); }
  };

  return (
    <View style={S.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      {/* Header */}
      <View style={S.header}>
        <Text style={S.headerTitle}>🆘 Emergency Contacts</Text>
        <Text style={S.headerSub}>Nepal emergency services</Text>
        <View style={[S.gpsPill, locating && { opacity: 0.5 }]}>
          {locating
            ? <><ActivityIndicator size="small" color={C.blue} style={{ marginRight: 6 }} /><Text style={S.gpsPillText}>Locating…</Text></>
            : <Text style={S.gpsPillText} numberOfLines={1}>
                {coords ? `📍 ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : '📍 GPS unavailable'}
              </Text>
          }
        </View>
      </View>

      <ScrollView contentContainerStyle={S.scroll} showsVerticalScrollIndicator={false}>

        {/* Quick Emergency Hotlines */}
        <Text style={S.sectionLabel}>Quick Emergency Hotlines</Text>
        <Text style={S.sectionSub}>Tap to send SOS alert with your GPS location</Text>

        <View style={S.hotlineGrid}>
          {HOTLINES.map(h => (
            <TouchableOpacity
              key={h.department}
              style={[S.hotlineCard, { backgroundColor: h.bg, borderColor: h.border }]}
              onPress={() => handleHotlineSOS(h)}
              disabled={sending !== null}
              activeOpacity={0.75}
            >
              {sending === h.department
                ? <ActivityIndicator color={h.color} size="large" style={{ marginBottom: 6 }} />
                : <Text style={S.hotlineIcon}>{h.icon}</Text>
              }
              <Text style={[S.hotlineNumber, { color: h.textColor }]}>{h.number}</Text>
              <Text style={[S.hotlineLabel,  { color: h.textColor }]}>{h.label}</Text>
              <View style={[S.hotlineBadge, { backgroundColor: h.color }]}>
                <Text style={S.hotlineBadgeText}>
                  {sending === h.department ? 'Sending…' : 'Send SOS'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Department Directory */}
        <Text style={[S.sectionLabel, { marginTop: 28 }]}>Department Directory</Text>
        <Text style={S.sectionSub}>Tap "Call" to dial directly</Text>

        <View style={S.deptList}>
          {DEPARTMENTS.map((d, i) => (
            <View key={i} style={S.deptCard}>
              <View style={[S.deptIconWrap, { backgroundColor: d.color + '18' }]}>
                <Text style={S.deptIcon}>{d.icon}</Text>
              </View>
              <View style={S.deptInfo}>
                <Text style={S.deptName}>{d.name}</Text>
                <View style={S.deptNumbers}>
                  {d.numbers.map(n => (
                    <Text key={n} style={[S.deptNum, { color: d.color }]}>{n}</Text>
                  ))}
                </View>
              </View>
              <TouchableOpacity
                style={[S.callBtn, { backgroundColor: d.color }]}
                onPress={() => callNumber(d.numbers[0])}
                activeOpacity={0.8}
              >
                <Text style={S.callBtnText}>Call</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        <View style={{ height: 48 }} />
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  header: {
    backgroundColor: C.white, paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 56 : 36, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: C.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 3,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: C.navy },
  headerSub:   { fontSize: 12, color: C.textMuted, marginTop: 2, marginBottom: 10 },
  gpsPill: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    backgroundColor: C.blueLight, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  gpsPillText: { fontSize: 11, fontWeight: '600', color: C.blueDark },

  scroll:       { padding: 16 },
  sectionLabel: { fontSize: 12, fontWeight: '800', color: C.navy, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  sectionSub:   { fontSize: 12, color: C.textMuted, marginBottom: 14 },

  hotlineGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  hotlineCard: {
    width: '47.5%', borderRadius: 16, padding: 16,
    alignItems: 'center', borderWidth: 1.5,
    shadowColor: C.cardShadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1, shadowRadius: 6, elevation: 2,
  },
  hotlineIcon:      { fontSize: 30, marginBottom: 6 },
  hotlineNumber:    { fontSize: 24, fontWeight: '900', letterSpacing: 1 },
  hotlineLabel:     { fontSize: 12, fontWeight: '700', marginTop: 3, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
  hotlineBadge:     { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, width: '100%', alignItems: 'center' },
  hotlineBadgeText: { color: C.white, fontSize: 11, fontWeight: '800' },

  deptList: { gap: 10 },
  deptCard: {
    backgroundColor: C.white, borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: C.border,
    shadowColor: C.cardShadow, shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1, shadowRadius: 4, elevation: 1,
  },
  deptIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  deptIcon:     { fontSize: 22 },
  deptInfo:     { flex: 1 },
  deptName:     { fontSize: 13, fontWeight: '700', color: C.navy, marginBottom: 4 },
  deptNumbers:  { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  deptNum:      { fontSize: 12, fontWeight: '600' },
  callBtn:      { borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  callBtnText:  { color: C.white, fontSize: 12, fontWeight: '800' },
});