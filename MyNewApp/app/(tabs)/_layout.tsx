/**
 * CivicEye — Tabs Layout
 * File: app/(tabs)/_layout.tsx
 *
 * CHANGES:
 *  - sos_dashboard tab: visible ONLY to SOS department staff
 *    (police / fire / ambulance / disaster)
 *  - sos tab (citizen red bubble): visible ONLY to non-staff citizens
 *  - Regular staff tabs (staff_dashboard, staff_reports, staff_profile):
 *    visible to non-SOS staff only
 *  - wasStaffRef tracks session type for correct logout redirect
 */

import React, { useEffect, useRef } from 'react';
import { Tabs, useRouter } from 'expo-router';
import { Platform, StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';

const C = {
  navy:     '#1A2E4A',
  blue:     '#4BB8E8',
  orange:   '#F5A623',
  red:      '#E53935',
  textMuted:'#6B7A96',
  white:    '#FFFFFF',
  border:   '#E2E8F0',
};

function SosIcon() {
  return (
    <View style={styles.sosWrap}>
      <View style={styles.sosBubble}>
        <Text style={styles.sosLabel}>SOS</Text>
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { isStaff, isSosDept, isLoggedIn, isLoading } = useAuth();
  const router = useRouter();

  // Track session type so logout navigates to correct login screen
  const wasStaffRef  = useRef(isStaff);
  const wasSosDeptRef = useRef(isSosDept);

  useEffect(() => {
    if (isStaff)    wasStaffRef.current   = true;
    if (isSosDept)  wasSosDeptRef.current = true;
    if (!isStaff && isLoggedIn) {
      wasStaffRef.current   = false;
      wasSosDeptRef.current = false;
    }
  }, [isStaff, isSosDept, isLoggedIn]);

  // Route guard on logout
  useEffect(() => {
    if (isLoading) return;
    if (!isLoggedIn) {
      if (wasStaffRef.current) {
        router.replace('/(auth)/staff-login');
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [isLoggedIn, isLoading]);

  // Role booleans — keep it readable
  const isRegularStaff = isStaff && !isSosDept;   // electricity/water/garbage/roads/other
  const isCitizen      = !isStaff;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.white,
          borderTopColor: C.border,
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          height: Platform.OS === 'ios' ? 84 : 64,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarActiveTintColor:   isSosDept ? C.red : isStaff ? C.orange : C.navy,
        tabBarInactiveTintColor: C.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginTop: 2 },
      }}
    >
      {/* ══════════════════════════════════════════════
          SOS DEPARTMENT TABS (police/fire/ambulance/disaster)
          ══════════════════════════════════════════════ */}
      <Tabs.Screen
        name="sos_dashboard"
        options={
          isSosDept
            ? {
                title: 'Alerts',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'warning' : 'warning-outline'} size={24} color={color} />
                ),
              }
            : { href: null }   // hidden from citizens AND regular staff
        }
      />


          {/* ══════════════════════════════════════════════
          REGULAR STAFF TABS (electricity/water/garbage/roads/other)
          ══════════════════════════════════════════════ */}
      <Tabs.Screen
        name="staff_dashboard"
        options={
          isRegularStaff
            ? {
                title: 'Dashboard',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'grid' : 'grid-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />
      <Tabs.Screen
        name="staff_reports"
        options={
          isRegularStaff
            ? {
                title: 'Reports',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'document-text' : 'document-text-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />
      
      <Tabs.Screen
        name="staff_profile"
        options={
          isSosDept
            ? {
                title: 'Profile',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={24} color={color} />
                ),
              }
            : isRegularStaff
            ? {
                title: 'Profile',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />

  

      {/* ══════════════════════════════════════════════
          CITIZEN TABS
          ══════════════════════════════════════════════ */}
      <Tabs.Screen
        name="dashboard"
        options={
          isCitizen
            ? {
                title: 'Home',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />
      <Tabs.Screen
        name="report"
        options={
          isCitizen
            ? {
                title: 'Report',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'camera' : 'camera-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />
      <Tabs.Screen
        name="sos"
        options={
          isCitizen
            ? {
                title: '',
                tabBarIcon: () => <SosIcon />,
                tabBarLabel: () => null,
              }
            : { href: null }   // hidden from ALL staff (SOS and regular)
        }
      />
      <Tabs.Screen
        name="track"
        options={
          isCitizen
            ? {
                title: 'Track',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'location' : 'location-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />
      <Tabs.Screen
        name="profile"
        options={
          isCitizen
            ? {
                title: 'Profile',
                tabBarIcon: ({ focused, color }) => (
                  <Ionicons name={focused ? 'person' : 'person-outline'} size={24} color={color} />
                ),
              }
            : { href: null }
        }
      />

      {/* Always hidden */}
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sosWrap:   { alignItems: 'center', justifyContent: 'center', marginBottom: Platform.OS === 'ios' ? 0 : 4 },
  sosBubble: {
    width: 52, height: 52, borderRadius: 26, backgroundColor: C.red,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: C.red, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 8, marginTop: -20,
  },
  sosLabel: { color: C.white, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
});