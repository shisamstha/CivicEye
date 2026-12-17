/**
 * CivicEye — Report Screen (Final Refined V2)
 * File: app/(tabs)/report.tsx
 *
 * REFINEMENTS:
 * - Header: Matches Dashboard size and padding (Compact).
 * - Header Color: Lightened Navy gradient (NavyMid to NavyLight/Blue tint).
 * - Header Icon: Professional Camera icon.
 * - Photo Area: Camera icon instead of "+" sign.
 * - Issue Type: 2x3 Grid layout (2 columns, 3 rows).
 * - Styling: Strictly using the specified color palette and cardShadow.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Dimensions, Image,
  KeyboardAvoidingView, Platform, ScrollView,
  StatusBar, StyleSheet, Switch, Text, TextInput,
  TouchableOpacity, View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location   from 'expo-location';
import { useRouter }   from 'expo-router';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { submitReport, ReportAiInsight, Report } from '../../services/api';
import { LinearGradient } from 'expo-linear-gradient';
import { ReportLocationMap } from '../../components/ReportLocationMap';
import { showAlert } from '../../utils/alert';

const { width } = Dimensions.get('window');

const C = {
  bg:           '#F0F2F5',
  white:        '#FFFFFF',
  navy:         '#1A2E4A',
  navyMid:      '#2C4A72',
  blue:         '#4BB8E8',
  blueDark:     '#3A90C4',
  blueLight:    '#E8F5FC',
  orange:       '#F5A623',
  orangeLight:  '#FFF4E0',
  green:        '#27AE60',
  greenLight:   '#E8F8EE',
  red:          '#E53935',
  redLight:     '#FFEBEE',
  border:       '#E2E8F0',
  textMuted:    '#6B7A96',
  text:         '#1A2E4A',
  cardShadow:   'rgba(26,46,74,0.08)',
};

const CATEGORIES = [
  { id: 'electricity', label: 'Electricity', icon: 'flash',        color: C.orange, bgColor: C.orangeLight, iconType: 'ion' },
  { id: 'water',       label: 'Water',       icon: 'water',        color: C.blue,   bgColor: C.blueLight,   iconType: 'ion' },
  { id: 'garbage',     label: 'Garbage',     icon: 'trash-outline', color: C.green,  bgColor: C.greenLight,  iconType: 'ion' },
  { id: 'roads',       label: 'Roads',       icon: 'road-variant', color: '#E67E22', bgColor: '#FFF4E0',     iconType: 'material' },
  { id: 'vandalism',   label: 'Vandalism',    icon: 'hammer-outline', color: '#9B59B6', bgColor: '#F5E8FF',     iconType: 'ion' },
  { id: 'other',       label: 'Other',       icon: 'help-circle-outline', color: C.textMuted, bgColor: '#F1F5F9', iconType: 'ion' },
];

export default function ReportScreen() {
  const router = useRouter();

  const [imageUri,   setImageUri]   = useState<string | null>(null);
  /** Only used when manualCategory is true */
  const [category,   setCategory]   = useState('');
  const [manualCategory, setManualCategory] = useState(false);
  const [title,      setTitle]      = useState('');
  const [description,setDescription]= useState('');
  const [location,   setLocation]   = useState('');
  const [coords,     setCoords]     = useState<{ lat: number; lng: number } | null>(null);
  const [locating,   setLocating]   = useState(false);
  const [locDenied,  setLocDenied]  = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done,       setDone]       = useState(false);
  const [aiInsight,  setAiInsight]  = useState<ReportAiInsight | null>(null);

  const refreshLocation = useCallback(async (silent = false) => {
    setLocating(true);
    setLocDenied(false);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocDenied(true);
        setCoords(null);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;
      setCoords({ lat, lng });
      if (Platform.OS !== 'web') {
        const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (geo[0]) {
          const g = geo[0];
          const line = [g.street, g.district, g.city, g.region].filter(Boolean).join(', ');
          setLocation(line || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        } else {
          setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
        }
      } else {
        setLocation(prev => prev.trim() ? prev : `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch (e: any) {
      if (!silent) {
        showAlert('Location', e?.message ?? 'Could not get GPS position. You can still type the address.');
      }
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    refreshLocation(true);
  }, [refreshLocation]);

  const pickImage = useCallback(async (source: 'camera' | 'gallery') => {
    if (source === 'camera') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') { showAlert('Permission needed', 'Camera access required.'); return; }
      const r = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: Platform.OS !== 'web', aspect: [4, 3] });
      if (!r.canceled) setImageUri(r.assets[0].uri);
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { showAlert('Permission needed', 'Gallery access required.'); return; }
      const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, allowsEditing: Platform.OS !== 'web', aspect: [4, 3] });
      if (!r.canceled) setImageUri(r.assets[0].uri);
    }
  }, []);

  const handlePhotoPress = () => {
    if (Platform.OS === 'web') {
      void pickImage('gallery');
      return;
    }
    Alert.alert('Add Photo', 'Choose a source for the photo', [
      { text: 'Camera',        onPress: () => pickImage('camera') },
      { text: 'Photo Library', onPress: () => pickImage('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSubmit = async () => {
    if (!imageUri) { showAlert('Photo required', 'Please add a photo of the issue.'); return; }
    if (manualCategory && !category) {
      showAlert('Category', 'Pick an issue type, or turn off “Choose myself” to let AI detect it from the photo.');
      return;
    }
    setSubmitting(true);
    try {
      const form = new FormData();
      if (Platform.OS === 'web') {
        const resp = await fetch(imageUri);
        const blob = await resp.blob();
        const ext = blob.type === 'image/png' ? 'png' : 'jpg';
        form.append('image', blob, `photo.${ext}`);
      } else {
        const fname = imageUri.split('/').pop() ?? 'photo.jpg';
        const ext   = fname.split('.').pop()?.toLowerCase() ?? 'jpg';
        form.append('image', { uri: imageUri, name: fname, type: ext === 'png' ? 'image/png' : 'image/jpeg' } as any);
      }
      form.append('title',       title.trim()       || 'Civic Issue');
      form.append('description', description.trim() || '');
      form.append('location',    location.trim()    || 'Unknown');
      form.append('manual_category_override', manualCategory ? 'true' : 'false');
      form.append('category',    manualCategory ? category : 'other');
      if (coords) { form.append('latitude', String(coords.lat)); form.append('longitude', String(coords.lng)); }
      const created = (await submitReport(form)) as Report;
      setAiInsight(created.ai ?? null);
      setDone(true);
    } catch (e: any) {
      showAlert('Submission failed', e.message || 'Please try again.');
    } finally { setSubmitting(false); }
  };

  const handleMapCoordinateChange = useCallback(async (lat: number, lng: number) => {
    setCoords({ lat, lng });
    try {
      const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      if (geo[0]) {
        const g = geo[0];
        const line = [g.street, g.district, g.city, g.region].filter(Boolean).join(', ');
        setLocation(line || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      } else {
        setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch {
      setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    }
  }, []);

  if (done) {
    const routedLabel = CATEGORIES.find(c => c.id === aiInsight?.category)?.label ?? aiInsight?.category;
    const aiOnlyLabel = CATEGORIES.find(c => c.id === aiInsight?.ai_category)?.label ?? aiInsight?.ai_category;
    return (
      <View style={[S.root, { alignItems: 'center', justifyContent: 'center', padding: 32 }]}>
        <View style={[S.successIconWrap, { backgroundColor: C.greenLight }]}>
          <Ionicons name="checkmark-circle" size={80} color={C.green} />
        </View>
        <Text style={S.successTitle}>Report Submitted!</Text>
        {aiInsight?.summary ? (
          <View style={S.aiBox}>
            <Text style={S.aiBoxTitle}>Routed to department</Text>
            <Text style={S.aiBoxCat}>{routedLabel}</Text>
            {aiInsight.manual_override && aiInsight.ai_category && aiInsight.ai_category !== aiInsight.category ? (
              <Text style={S.aiBoxHint}>AI saw this as: {aiOnlyLabel}</Text>
            ) : null}
            {aiInsight.manual_override ? (
              <Text style={S.aiBoxHint}>Category used from your choice (not AI).</Text>
            ) : (
              <Text style={S.aiBoxHint}>Category chosen from your photo by AI.</Text>
            )}
            <Text style={[S.aiBoxText, { marginTop: 10 }]}>{aiInsight.summary}</Text>
            {aiInsight.reason ? <Text style={S.aiBoxReason}>{aiInsight.reason}</Text> : null}
          </View>
        ) : null}
        <Text style={S.successSub}>
          Thank you for your contribution. Your report is routed to the matching department. You can track status anytime.
        </Text>
        <TouchableOpacity style={S.doneBtn} onPress={() => {
          setDone(false);
          setAiInsight(null);
          setImageUri(null);
          setTitle('');
          setDescription('');
          setCategory('');
          setManualCategory(false);
          router.replace('/(tabs)/dashboard' as any);
        }}>
          <Text style={S.doneBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor={C.navy} />

      {/* Compact Lighter Navy Gradient Header (Matching Dashboard Size) */}
      <LinearGradient colors={[C.navyMid, C.blueDark]} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={S.header}>
        <View style={S.headerTitleRow}>
          <Ionicons name="camera" size={22} color={C.white} style={{ marginRight: 10 }} />
          <Text style={S.headerTitle}>Report Issue</Text>
        </View>
        <Text style={S.headerSub}>Help us improve your city by reporting local issues.</Text>
      </LinearGradient>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={S.content}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >

          {/* ── Photo Section ── */}
          <View style={S.card}>
            <View style={S.cardHeader}>
              <View style={[S.cardIconCircle, { backgroundColor: C.blueLight }]}>
                <Ionicons name="camera" size={18} color={C.blue} />
              </View>
              <Text style={S.cardTitle}>Issue Photo <Text style={S.required}>*</Text></Text>
            </View>
            {imageUri ? (
              <View style={S.previewContainer}>
                <Image source={{ uri: imageUri }} style={S.previewImg} resizeMode="cover" />
                <TouchableOpacity style={S.changeBtn} onPress={handlePhotoPress}>
                  <Ionicons name="refresh" size={16} color={C.white} style={{ marginRight: 6 }} />
                  <Text style={S.changeBtnText}>Change Photo</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={S.photoPlaceholder} onPress={handlePhotoPress} activeOpacity={0.8}>
                <View style={[S.photoIconCircle, { backgroundColor: C.blueLight }]}>
                  <Ionicons name="camera" size={40} color={C.blue} />
                </View>
                <Text style={S.photoPlaceholderText}>Tap to upload photo or take a photo</Text>
                <Text style={S.photoPlaceholderSub}>Camera or Gallery</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* ── Category: AI default; optional manual override ── */}
          <View style={S.card}>
            <View style={S.cardHeader}>
              <View style={[S.cardIconCircle, { backgroundColor: C.orangeLight }]}>
                <Ionicons name="sparkles" size={18} color={C.orange} />
              </View>
              <Text style={S.cardTitle}>Issue Type</Text>
            </View>
            <Text style={S.aiInfo}>
              By default your report is <Text style={S.aiInfoBold}>classified from the photo by AI</Text> and sent to the matching department (water → water portal, electricity → electricity portal, etc.).
            </Text>
            <View style={S.switchRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={S.switchLabel}>I will choose the category myself</Text>
                <Text style={S.switchSub}>Turn on only if you want to override AI.</Text>
              </View>
              <Switch
                value={manualCategory}
                onValueChange={(v) => {
                  setManualCategory(v);
                  if (!v) setCategory('');
                }}
                trackColor={{ false: C.border, true: C.blue }}
                thumbColor={C.white}
              />
            </View>
            {manualCategory ? (
              <View style={S.gridRow}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      S.gridItem,
                      category === cat.id && { backgroundColor: cat.color, borderColor: cat.color }
                    ]}
                    onPress={() => setCategory(p => p === cat.id ? '' : cat.id)}
                    activeOpacity={0.8}
                  >
                    {cat.iconType === 'material' ? (
                      <MaterialCommunityIcons name={cat.icon as any} size={20} color={category === cat.id ? C.white : cat.color} />
                    ) : (
                      <Ionicons name={cat.icon as any} size={20} color={category === cat.id ? C.white : cat.color} />
                    )}
                    <Text style={[S.gridText, category === cat.id && S.gridTextActive]}>{cat.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>

          {/* ── Details Section ── */}
          <View style={S.card}>
            <View style={S.cardHeader}>
              <View style={[S.cardIconCircle, { backgroundColor: C.bg }]}>
                <Ionicons name="create" size={18} color={C.navy} />
              </View>
              <Text style={S.cardTitle}>Issue Details</Text>
            </View>
            
            <Text style={S.inputLabel}>Title <Text style={S.optional}>(Optional)</Text></Text>
            <TextInput 
              style={S.input} 
              placeholder="e.g. Broken street light near school" 
              placeholderTextColor={C.textMuted} 
              value={title} 
              onChangeText={setTitle} 
              maxLength={120} 
            />

            <View style={{ height: 20 }} />

            <Text style={S.inputLabel}>Description <Text style={S.optional}>(Optional)</Text></Text>
            <TextInput 
              style={[S.input, { height: 100, textAlignVertical: 'top', paddingTop: 12 }]} 
              placeholder="Describe the issue in more detail…" 
              placeholderTextColor={C.textMuted} 
              value={description} 
              onChangeText={setDescription} 
              multiline 
              maxLength={800} 
            />
            <Text style={S.charCount}>{description.length}/800</Text>
          </View>

          {/* ── Location Section ── */}
          <View style={S.card}>
            <View style={S.cardHeader}>
              <View style={[S.cardIconCircle, { backgroundColor: C.greenLight }]}>
                <Ionicons name="location" size={18} color={C.green} />
              </View>
              <Text style={S.cardTitle}>Location <Text style={S.optional}>(GPS + tap map to expand)</Text></Text>
              {locating && <ActivityIndicator size="small" color={C.green} style={{ marginLeft: 8 }} />}
            </View>
            {locDenied && (
              <Text style={S.locWarn}>
                Location permission is off. Enable it in system settings for GPS, or type the address below. You can tap Refresh after enabling.
              </Text>
            )}
            <View style={S.locationActions}>
              <TouchableOpacity style={S.locActionBtn} onPress={() => refreshLocation(false)} disabled={locating}>
                <Ionicons name="refresh" size={18} color={C.blue} />
                <Text style={S.locActionText}>Refresh GPS</Text>
              </TouchableOpacity>
            </View>
            {coords && !locating && (
              <ReportLocationMap
                latitude={coords.lat}
                longitude={coords.lng}
                onCoordinateChange={handleMapCoordinateChange}
              />
            )}
            <View style={S.locationBox}>
              <TextInput 
                style={[S.input, { borderBottomWidth: 0, marginBottom: 0, flex: 1 }]} 
                placeholder="Address / area name" 
                placeholderTextColor={C.textMuted} 
                value={location} 
                onChangeText={setLocation} 
                maxLength={200} 
              />
              {coords && !locating && (
                <View style={[S.gpsBadge, { backgroundColor: C.greenLight }]}>
                  <View style={[S.gpsDot, { backgroundColor: C.green }]} />
                  <Text style={[S.gpsBadgeText, { color: C.green }]}>GPS</Text>
                </View>
              )}
            </View>
          </View>

          {/* ── Submit Button ── */}
          <TouchableOpacity
            style={[S.submitBtn, (!imageUri || submitting) && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={!imageUri || submitting}
            activeOpacity={0.9}
          >
            {submitting ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Ionicons name="send" size={20} color={C.white} style={{ marginRight: 12 }} />
                <Text style={S.submitText}>Submit Report</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root:    { flex: 1, backgroundColor: C.bg },
  header:  { 
    paddingHorizontal: 18, 
    paddingTop: Platform.OS === 'ios' ? 56 : 36, 
    paddingBottom: 14, 
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    ...Platform.select({
      ios: { shadowColor: C.navy, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6 },
      android: { elevation: 4 },
    }),
  },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: C.white },
  headerSub:   { fontSize: 12, color: 'rgba(255,255,255,0.75)', lineHeight: 16 },
  
  content: { paddingHorizontal: 16, paddingTop: 16 },

  card: { 
    backgroundColor: C.white, 
    borderRadius: 18, 
    padding: 16, 
    marginBottom: 16, 
    ...Platform.select({
      ios: { shadowColor: C.navy, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.08, shadowRadius: 10 },
      android: { elevation: 2 },
    }),
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  cardIconCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  cardTitle:  { fontSize: 16, fontWeight: '700', color: C.navy },
  required:   { color: C.red },
  optional:   { color: C.textMuted, fontWeight: '400', fontSize: 12 },
  aiInfo:     { fontSize: 13, color: C.textMuted, lineHeight: 20, marginBottom: 14 },
  aiInfoBold: { fontWeight: '700', color: C.navy },
  switchRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  switchLabel:{ fontSize: 14, fontWeight: '700', color: C.navy },
  switchSub:  { fontSize: 11, color: C.textMuted, marginTop: 2 },

  photoPlaceholder: { 
    backgroundColor: C.blueLight, 
    borderRadius: 16, 
    height: 160, 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: C.blue,
    borderStyle: 'dashed',
  },
  photoIconCircle: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  photoPlaceholderText: { fontSize: 15, fontWeight: '700', color: C.blue, marginBottom: 4, textAlign: 'center', paddingHorizontal: 20 },
  photoPlaceholderSub:  { fontSize: 12, color: C.textMuted },

  previewContainer: { borderRadius: 16, overflow: 'hidden' },
  previewImg: { width: '100%', height: 220 },
  changeBtn: { 
    position: 'absolute', bottom: 16, right: 16,
    backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 16, paddingVertical: 10, 
    borderRadius: 25, flexDirection: 'row', alignItems: 'center' 
  },
  changeBtnText: { color: C.white, fontSize: 13, fontWeight: '600' },

  gridRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  gridItem: { 
    width: '48%', 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 10, 
    paddingHorizontal: 12, 
    paddingVertical: 14, 
    borderRadius: 12, 
    borderWidth: 1.5, 
    borderColor: C.border,
    backgroundColor: C.white,
  },
  gridText: { fontSize: 13, fontWeight: '700', color: C.textMuted, flex: 1 },
  gridTextActive: { color: C.white },

  inputLabel: { fontSize: 14, fontWeight: '600', color: C.textMuted, marginBottom: 8 },
  input: { 
    fontSize: 15, color: C.navy, fontWeight: '500',
    backgroundColor: C.bg,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  charCount: { textAlign: 'right', fontSize: 11, color: C.textMuted, marginTop: 6 },

  locationBox: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: C.bg, borderRadius: 12, 
    borderWidth: 1, borderColor: C.border,
    paddingRight: 12
  },
  gpsBadge: { 
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 
  },
  gpsDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  gpsBadgeText: { fontSize: 11, fontWeight: '700' },

  submitBtn: {
    backgroundColor: C.blue,
    borderRadius: 16,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...Platform.select({
      ios: { shadowColor: C.blue, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12 },
      android: { elevation: 6 },
    }),
  },
  submitText: { fontSize: 18, fontWeight: '800', color: C.white, letterSpacing: 0.5 },

  successIconWrap: { 
    width: 100, height: 100, borderRadius: 50, 
    alignItems: 'center', justifyContent: 'center', marginBottom: 24 
  },
  successTitle:  { fontSize: 30, fontWeight: '800', color: C.navy, marginBottom: 12 },
  successSub:    { fontSize: 16, color: C.textMuted, textAlign: 'center', lineHeight: 24, marginBottom: 40, paddingHorizontal: 20 },
  aiBox:         { width: '100%', backgroundColor: C.blueLight, borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: C.border },
  aiBoxTitle:    { fontSize: 11, fontWeight: '800', color: C.textMuted, textTransform: 'uppercase', marginBottom: 6 },
  aiBoxCat:      { fontSize: 18, fontWeight: '800', color: C.navy, marginBottom: 8 },
  aiBoxText:     { fontSize: 14, color: C.text, lineHeight: 22, marginBottom: 8 },
  aiBoxReason:   { fontSize: 12, color: C.textMuted, fontStyle: 'italic', lineHeight: 18 },
  aiBoxHint:     { fontSize: 12, color: C.blueDark, fontWeight: '600', marginBottom: 4 },
  doneBtn:       { backgroundColor: C.navy, paddingHorizontal: 40, paddingVertical: 18, borderRadius: 16 },
  doneBtnText:   { color: C.white, fontSize: 16, fontWeight: '700' },

  locWarn:       { fontSize: 12, color: C.red, lineHeight: 18, marginBottom: 12 },
  locationActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  locActionBtn:  { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.bg, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  locActionText: { fontSize: 13, fontWeight: '700', color: C.navy },
});