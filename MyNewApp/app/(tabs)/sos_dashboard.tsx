/**
 * CivicEye — SOS Department Dashboard
 * File: app/(tabs)/sos_dashboard.tsx
 *
 * For Police / Fire / Ambulance / Disaster department staff.
 * Shows ONLY SOS alerts directed at their department.
 * Triggers siren sound + vibration when pending alerts exist.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, Modal, Platform,
  RefreshControl, ScrollView, StatusBar, StyleSheet,
  Text, TouchableOpacity, Vibration, View,
} from 'react-native';
// import { Audio } from 'expo-av';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import {
  fetchReports, updateReportStatus, fetchStats,
  Report, DashboardStats,
} from '../../services/api';
import { showAlert } from '../../utils/alert';

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:          '#F0F2F5',
  white:       '#FFFFFF',
  navy:        '#1A2E4A',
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
  textSec:     '#4A6880',
  cardShadow:  'rgba(26,46,74,0.08)',
};

const DEPT_CONFIG: Record<string, { label: string; icon: string; color: string; emergencyNum: string }> = {
  police:    { label: 'Police',    icon: '🛡️', color: C.navy,   emergencyNum: '100'  },
  fire:      { label: 'Fire',      icon: '🔥', color: C.red,    emergencyNum: '101'  },
  ambulance: { label: 'Ambulance', icon: '🚑', color: C.green,  emergencyNum: '102'  },
  disaster:  { label: 'Disaster',  icon: '⚠️', color: C.orange, emergencyNum: '1149' },
};

// ─── Siren hook ───────────────────────────────────────────────────────────────
function useSiren() {
  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeRef = useRef(false);

  const start = useCallback(async () => {
    if (activeRef.current) return;

    activeRef.current = true;

    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'doNotMix',
      });

      const player = createAudioPlayer(
        'https://www.soundjay.com/buttons/sounds/beep-07.wav'
      );

      player.volume = 1.0;
      playerRef.current = player;

      // Emergency vibration pattern
      if (Platform.OS !== 'web') {
        const VIBRATION_PATTERN = [0, 500, 300, 500, 300, 500];
        Vibration.vibrate(VIBRATION_PATTERN, true);
      }

      // Play alert every 1.5 seconds
      const playBeep = () => {
        try {
          const currentPlayer = playerRef.current;

          if (currentPlayer) {
            currentPlayer.seekTo(0);
            currentPlayer.play();
          }
        } catch (error) {
          console.log('[Siren] Beep playback error:', error);
        }
      };

      playBeep();

      intervalRef.current = setInterval(() => {
        playBeep();
      }, 1500);

    } catch (error) {
      console.log('[Siren] Could not start sound:', error);

      // Fallback to vibration if audio fails
      if (Platform.OS !== 'web') {
        Vibration.vibrate(
          [0, 500, 300, 500, 300, 500],
          true
        );
      }
    }
  }, []);

  const stop = useCallback(async () => {
    if (!activeRef.current) return;

    activeRef.current = false;

    if (Platform.OS !== 'web') {
      Vibration.cancel();
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (playerRef.current) {
      try {
        playerRef.current.pause();
        playerRef.current.remove();
      } catch (error) {
        console.log('[Siren] Player cleanup error:', error);
      }

      playerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    start,
    stop,
    isActive: activeRef,
  };
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; text: string; label: string }> = {
    resolved:    { bg: C.greenLight, text: C.green,    label: 'Resolved'   },
    pending:     { bg: C.redLight,   text: C.red,      label: 'Pending'    },
    in_progress: { bg: C.blueLight,  text: C.blueDark, label: 'Responding' },
  };
  const cfg = map[status] ?? { bg: C.blueLight, text: C.blueDark, label: status };
  return (
    <View style={[SB.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[SB.text, { color: cfg.text }]}>{cfg.label}</Text>
    </View>
  );
}
const SB = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  text:  { fontSize: 11, fontWeight: '700' },
});

// ─── SOS Detail Modal ─────────────────────────────────────────────────────────
function SOSDetailModal({
  report, visible, onClose, onUpdated, deptColor,
}: {
  report: Report | null; visible: boolean; deptColor: string;
  onClose: () => void; onUpdated: (r: Report) => void;
}) {
  const [updating, setUpdating] = useState(false);
  if (!report) return null;

  const handleStatus = async (newStatus: string) => {
    setUpdating(true);
    try {
      const updated = await updateReportStatus(report.id, newStatus);
      onUpdated(updated);
      showAlert('✓ Updated', `Report marked as ${newStatus.replace('_', ' ')}`);
    } catch (e: any) {
      showAlert('Error', e.message);
    } finally { setUpdating(false); }
  };

  const openMaps = () => {
    if (!report.latitude || !report.longitude) return;
    Linking.openURL(`https://maps.google.com/?q=${report.latitude},${report.longitude}`)
      .catch(() => Alert.alert('Cannot open maps'));
  };

  const STATUS_OPTS = [
    { value: 'in_progress', label: 'Responding', color: C.blue   },
    { value: 'resolved',    label: 'Resolved',   color: C.green  },
    { value: 'pending',     label: 'Pending',    color: C.orange },
  ];

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent>
      <View style={MD.root}>
        <View style={MD.header}>
          <TouchableOpacity onPress={onClose} style={MD.closeBtn}>
            <Ionicons name="chevron-down" size={28} color={C.textMuted} />
          </TouchableOpacity>
          <View style={MD.sosBadge}>
            <Text style={MD.sosBadgeText}>🆘 SOS</Text>
          </View>
          <Text style={MD.headerTitle} numberOfLines={1}>{report.title}</Text>
        </View>

        <ScrollView contentContainerStyle={MD.content}>
          <View style={MD.card}>
            <Text style={MD.cardTitle}>📍 Incident Location</Text>
            <Text style={MD.locText}>{report.location || 'No address'}</Text>
            {report.latitude && report.longitude && (
              <>
                <Text style={MD.coordText}>
                  GPS: {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
                </Text>
                <TouchableOpacity
                  style={[MD.mapsBtn, { backgroundColor: deptColor }]}
                  onPress={openMaps}
                >
                  <Text style={MD.mapsBtnText}>📍 Open in Google Maps</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <View style={MD.card}>
            <Text style={MD.cardTitle}>Alert Details</Text>
            <View style={MD.row}>
              <Text style={MD.label}>Time Received</Text>
              <Text style={MD.value}>
                {new Date(report.created_at).toLocaleString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </Text>
            </View>
            <View style={MD.row}>
              <Text style={MD.label}>Status</Text>
              <StatusBadge status={report.status} />
            </View>
            {!!report.description && (
              <View style={MD.row}>
                <Text style={MD.label}>Description</Text>
                <Text style={MD.value}>{report.description}</Text>
              </View>
            )}
          </View>

          <View style={MD.card}>
            <Text style={MD.cardTitle}>Update Status</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              {STATUS_OPTS.map(opt => {
                const isActive = report.status === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      MD.statusBtn,
                      isActive
                        ? { backgroundColor: opt.color, borderColor: opt.color }
                        : { borderColor: C.border },
                    ]}
                    onPress={() => handleStatus(opt.value)}
                    disabled={updating || isActive}
                    activeOpacity={0.85}
                  >
                    {updating && !isActive
                      ? <ActivityIndicator size="small" color={opt.color} />
                      : <Text style={[MD.statusBtnText, { color: isActive ? C.white : C.textSec }]}>
                          {opt.label}
                        </Text>
                    }
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const MD = StyleSheet.create({
  root:         { flex: 1, backgroundColor: C.bg },
  header:       { backgroundColor: C.white, paddingTop: Platform.OS === 'ios' ? 54 : 34, paddingBottom: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.border, gap: 8 },
  closeBtn:     { alignSelf: 'flex-start', padding: 4 },
  sosBadge:     { alignSelf: 'flex-start', backgroundColor: C.red, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  sosBadgeText: { color: C.white, fontWeight: '900', fontSize: 13 },
  headerTitle:  { fontSize: 16, fontWeight: '800', color: C.navy },
  content:      { padding: 16 },
  card:         { backgroundColor: C.white, borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border, elevation: 2 },
  cardTitle:    { fontSize: 15, fontWeight: '800', color: C.navy, marginBottom: 12 },
  locText:      { fontSize: 15, fontWeight: '600', color: C.navy, marginBottom: 6 },
  coordText:    { fontSize: 12, color: C.textMuted, marginBottom: 12 },
  mapsBtn:      { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  mapsBtnText:  { color: C.white, fontWeight: '700', fontSize: 14 },
  row:          { marginBottom: 12 },
  label:        { fontSize: 11, fontWeight: '700', color: C.textSec, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  value:        { fontSize: 14, color: C.navy, fontWeight: '500' },
  statusBtn:    { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', backgroundColor: C.bg },
  statusBtnText:{ fontSize: 12, fontWeight: '700' },
});

// ─── Main SOS Dashboard ───────────────────────────────────────────────────────
export default function SOSDashboardScreen() {
  const { user, department } = useAuth();
  const siren = useSiren();

  const deptKey = (department || 'police').toLowerCase();
  const deptCfg = DEPT_CONFIG[deptKey] || DEPT_CONFIG.police;

  const [reports,    setReports]    = useState<Report[]>([]);
  const [stats,      setStats]      = useState<DashboardStats>({ total: 0, resolved: 0, pending: 0, in_progress: 0 });
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter,     setFilter]     = useState<'all' | 'pending' | 'in_progress' | 'resolved'>('all');
  const [selected,   setSelected]   = useState<Report | null>(null);
  const [modalOpen,  setModalOpen]  = useState(false);
  const [sirenOn,    setSirenOn]    = useState(false);

  // ── Siren logic ─────────────────────────────────────────────────────────────
  // Start siren when there are pending SOS alerts, stop when all handled
  const manageSiren = useCallback((pendingCount: number) => {
    if (pendingCount > 0 && !sirenOn) {
      setSirenOn(true);
      siren.start();
    } else if (pendingCount === 0 && sirenOn) {
      setSirenOn(false);
      siren.stop();
    }
  }, [sirenOn, siren]);

  const load = useCallback(async () => {
    try {
      const [s, r] = await Promise.all([
        fetchStats(department ?? undefined),
        fetchReports({ department: department ?? undefined, sos: true }),
      ]);
      setStats(s);
      setReports(r);
      // Trigger siren if pending SOS alerts exist
      manageSiren(s.pending);
    } catch (e: any) { Alert.alert('Error', e.message); }
  }, [department, manageSiren]);

  useEffect(() => {
    load().finally(() => setLoading(false));

    // Poll every 15 seconds for new SOS alerts while screen is open
    const poll = setInterval(() => { load(); }, 15000);
    return () => clearInterval(poll);
  }, []);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const stopSiren = () => {
    setSirenOn(false);
    siren.stop();
  };

  const filtered = filter === 'all' ? reports : reports.filter(r => r.status === filter);

  const FILTERS: Array<{ key: typeof filter; label: string; count: number }> = [
    { key: 'all',         label: 'All',        count: stats.total       },
    { key: 'pending',     label: 'Pending',    count: stats.pending     },
    { key: 'in_progress', label: 'Responding', count: stats.in_progress },
    { key: 'resolved',    label: 'Resolved',   count: stats.resolved    },
  ];

  return (
    <View style={S.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      {/* Header */}
      <View style={S.header}>
        <View style={S.headerRow}>
          <View style={[S.deptIconWrap, { backgroundColor: deptCfg.color + '18' }]}>
            <Text style={{ fontSize: 26 }}>{deptCfg.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={S.headerTitle}>{deptCfg.label} Department</Text>
            <Text style={S.headerSub}>SOS Alert Dashboard</Text>
          </View>
          <TouchableOpacity
            style={[S.callBtn, { backgroundColor: deptCfg.color }]}
            onPress={() => Linking.openURL(`tel:${deptCfg.emergencyNum}`).catch(() => {})}
          >
            <Text style={S.callBtnText}>📞 {deptCfg.emergencyNum}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Siren active banner ── */}
      {sirenOn && (
        <View style={S.sirenBanner}>
          <View style={S.sirenLeft}>
            <Text style={S.sirenEmoji}>🚨</Text>
            <View>
              <Text style={S.sirenTitle}>ACTIVE SOS ALERT</Text>
              <Text style={S.sirenSub}>{stats.pending} pending alert{stats.pending > 1 ? 's' : ''} — immediate response needed</Text>
            </View>
          </View>
          <TouchableOpacity style={S.sirenStopBtn} onPress={stopSiren}>
            <Text style={S.sirenStopText}>Silence</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[deptCfg.color]}
            tintColor={deptCfg.color}
          />
        }
      >
        {/* Stats row */}
        <View style={S.statsRow}>
          <View style={[S.statCard, { backgroundColor: C.red }]}>
            <Text style={S.statVal}>{stats.pending}</Text>
            <Text style={S.statLbl}>Pending</Text>
          </View>
          <View style={[S.statCard, { backgroundColor: C.blue }]}>
            <Text style={S.statVal}>{stats.in_progress}</Text>
            <Text style={S.statLbl}>Responding</Text>
          </View>
          <View style={[S.statCard, { backgroundColor: C.green }]}>
            <Text style={S.statVal}>{stats.resolved}</Text>
            <Text style={S.statLbl}>Resolved</Text>
          </View>
        </View>

        {/* Warning banner */}
        {stats.pending > 0 && (
          <View style={S.alertBanner}>
            <Text style={S.alertBannerText}>
              🔴 {stats.pending} SOS alert{stats.pending > 1 ? 's' : ''} awaiting response
            </Text>
          </View>
        )}

        {/* Filter tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={S.filterRow}
        >
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[
                S.filterBtn,
                filter === f.key && { backgroundColor: deptCfg.color, borderColor: deptCfg.color },
              ]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[S.filterText, filter === f.key && { color: C.white }]}>
                {f.label} ({f.count})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Alert list */}
        <View style={{ padding: 16 }}>
          <Text style={S.listTitle}>SOS Alerts</Text>

          {loading ? (
            <ActivityIndicator size="large" color={deptCfg.color} style={{ marginTop: 40 }} />
          ) : filtered.length === 0 ? (
            <View style={S.empty}>
              <Text style={{ fontSize: 48, marginBottom: 12 }}>{deptCfg.icon}</Text>
              <Text style={S.emptyTitle}>
                No {filter === 'all' ? '' : filter.replace('_', ' ') + ' '}alerts
              </Text>
              <Text style={S.emptySub}>Pull down to refresh</Text>
            </View>
          ) : (
            filtered.map(r => (
              <TouchableOpacity
                key={r.id}
                style={[S.alertCard, r.status === 'pending' && S.alertCardUrgent]}
                onPress={() => { setSelected(r); setModalOpen(true); }}
                activeOpacity={0.85}
              >
                <View style={[S.urgentBar, {
                  backgroundColor:
                    r.status === 'pending'     ? C.red  :
                    r.status === 'in_progress' ? C.blue : C.green,
                }]} />

                <View style={S.alertContent}>
                  <View style={S.alertTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={S.alertTitle} numberOfLines={1}>{r.title}</Text>
                      <Text style={S.alertTime}>
                        {new Date(r.created_at).toLocaleString('en-US', {
                          month: 'short', day: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <StatusBadge status={r.status} />
                  </View>

                  <View style={S.alertLocRow}>
                    <Text style={S.alertLocIcon}>📍</Text>
                    <Text style={S.alertLoc} numberOfLines={2}>
                      {r.location || 'Location unavailable'}
                    </Text>
                  </View>

                  {r.latitude && r.longitude && (
                    <Text style={S.alertGps}>
                      GPS: {r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}
                    </Text>
                  )}

                  <View style={S.alertActions}>
                    <TouchableOpacity
                      style={[S.respondBtn, { backgroundColor: deptCfg.color }]}
                      onPress={() => { setSelected(r); setModalOpen(true); }}
                    >
                      <Text style={S.respondBtnText}>View & Respond</Text>
                    </TouchableOpacity>
                    {r.latitude && r.longitude && (
                      <TouchableOpacity
                        style={S.mapsBtn}
                        onPress={() =>
                          Linking.openURL(
                            `https://maps.google.com/?q=${r.latitude},${r.longitude}`
                          ).catch(() => {})
                        }
                      >
                        <Text style={S.mapsBtnText}>🗺 Navigate</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      <SOSDetailModal
        report={selected}
        visible={modalOpen}
        deptColor={deptCfg.color}
        onClose={() => setModalOpen(false)}
        onUpdated={updated => {
          const updatedReports = reports.map(r => r.id === updated.id ? updated : r);
          setReports(updatedReports);
          setSelected(updated);
          // Recalculate pending count and manage siren
          const newPending = updatedReports.filter(r => r.status === 'pending').length;
          manageSiren(newPending);
          fetchStats(department ?? undefined).then(setStats).catch(() => {});
        }}
      />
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
  headerRow:   { flexDirection: 'row', alignItems: 'center', gap: 14 },
  deptIconWrap:{ width: 50, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: C.navy },
  headerSub:   { fontSize: 12, color: C.textMuted, marginTop: 2 },
  callBtn:     { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  callBtnText: { color: C.white, fontSize: 12, fontWeight: '700' },

  // Siren banner
  sirenBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: C.red, paddingHorizontal: 16, paddingVertical: 12,
    gap: 10,
  },
  sirenLeft:    { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  sirenEmoji:   { fontSize: 24 },
  sirenTitle:   { fontSize: 13, fontWeight: '900', color: C.white, letterSpacing: 0.5 },
  sirenSub:     { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  sirenStopBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  sirenStopText:{ color: C.white, fontSize: 12, fontWeight: '800' },

  statsRow: { flexDirection: 'row', padding: 16, gap: 10 },
  statCard: {
    flex: 1, borderRadius: 12, paddingVertical: 16, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  statVal: { fontSize: 24, fontWeight: '900', color: C.white },
  statLbl: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.8)', marginTop: 2 },

  alertBanner: {
    marginHorizontal: 16, marginBottom: 8, backgroundColor: C.redLight,
    borderRadius: 12, paddingVertical: 10, paddingHorizontal: 16,
    borderWidth: 1, borderColor: C.red + '44',
  },
  alertBannerText: { color: C.red, fontWeight: '700', fontSize: 13 },

  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  filterBtn: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: C.border, backgroundColor: C.white,
  },
  filterText: { fontSize: 12, fontWeight: '700', color: C.textMuted },

  listTitle: { fontSize: 16, fontWeight: '800', color: C.navy, marginBottom: 14 },

  alertCard: {
    backgroundColor: C.white, borderRadius: 16, marginBottom: 12,
    overflow: 'hidden', flexDirection: 'row',
    borderWidth: 1, borderColor: C.border, elevation: 2,
  },
  alertCardUrgent: { borderColor: C.red + '55' },
  urgentBar:       { width: 5 },
  alertContent:    { flex: 1, padding: 14 },
  alertTop:        { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  alertTitle:      { fontSize: 15, fontWeight: '800', color: C.navy, marginBottom: 3 },
  alertTime:       { fontSize: 11, color: C.textMuted },
  alertLocRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginBottom: 4 },
  alertLocIcon:    { fontSize: 13, marginTop: 1 },
  alertLoc:        { flex: 1, fontSize: 13, color: C.textMuted, lineHeight: 18 },
  alertGps:        { fontSize: 11, color: C.blue, marginBottom: 12 },
  alertActions:    { flexDirection: 'row', gap: 8 },
  respondBtn:      { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  respondBtnText:  { color: C.white, fontSize: 12, fontWeight: '700' },
  mapsBtn:         { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg },
  mapsBtnText:     { fontSize: 12, fontWeight: '700', color: C.navy },

  empty:      { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.navy, marginBottom: 6 },
  emptySub:   { fontSize: 13, color: C.textMuted },
});