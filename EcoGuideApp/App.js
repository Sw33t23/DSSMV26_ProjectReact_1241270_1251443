import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { EcoStore } from './src/flux/EcoStore';
import { restoreSession, logout } from './src/flux/actions/authActions';
import { fetchLeaderboard } from './src/flux/actions/leaderboardActions';
import { clearError } from './src/flux/actions/appActions';
import { AuthScreen } from './src/screens/AuthScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { EcopontosScreen } from './src/screens/EcopontosScreen';
import { RecycleScreen } from './src/screens/RecycleScreen';
import { BadgesScreen } from './src/screens/BadgesScreen';
import { LeaderboardScreen } from './src/screens/LeaderboardScreen';

export default function App() {
  const [state, setState] = useState(EcoStore.getState());
  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    const onChange = () => setState({ ...EcoStore.getState() });
    EcoStore.addChangeListener(onChange);
    restoreSession();

    return () => {
      EcoStore.removeChangeListener(onChange);
    };
  }, []);

  if (!state.currentUser) {
    return (
      <AuthScreen
        loading={state.loading}
        error={state.error}
        onAuthenticated={() => setActiveTab('home')}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>🌱 EcoGuide</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => logout()}>
          <Text style={styles.logoutText}>Sair</Text>
        </TouchableOpacity>
      </View>

      {state.error && (
        <TouchableOpacity style={styles.errorBanner} onPress={() => clearError()}>
          <Text style={styles.errorText}>{state.error}  ✕</Text>
        </TouchableOpacity>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'home' && (
          <HomeScreen
            user={state.currentUser}
            onOpenLeaderboard={() => {
              fetchLeaderboard();
              setActiveTab('leaderboard');
            }}
          />
        )}

        {activeTab === 'ecopontos' && (
          <EcopontosScreen
            ecopontos={state.ecopontos}
            selectedEcoponto={state.selectedEcoponto}
            onSelectDone={() => setActiveTab('recycle')}
          />
        )}

        {activeTab === 'recycle' && (
          <RecycleScreen
            selectedEcoponto={state.selectedEcoponto}
            records={state.records}
            loading={state.loading}
          />
        )}

        {activeTab === 'badges' && <BadgesScreen totalPoints={state.currentUser.total_points} />}

        {activeTab === 'leaderboard' && (
          <LeaderboardScreen
            leaderboard={state.leaderboard}
            currentUserId={state.currentUser.id}
          />
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {[
          { tab: 'home', icon: '🏠', label: 'Início' },
          { tab: 'ecopontos', icon: '📍', label: 'Ecopontos' },
          { tab: 'recycle', icon: '♻️', label: 'Reciclar' },
          { tab: 'badges', icon: '🎖️', label: 'Medalhas' },
          { tab: 'leaderboard', icon: '🏆', label: 'Ranking' },
        ].map(({ tab, icon, label }) => (
          <TouchableOpacity
            key={tab}
            style={[styles.navBtn, activeTab === tab && styles.navBtnActive]}
            onPress={() => {
              if (tab === 'leaderboard') fetchLeaderboard();
              setActiveTab(tab);
            }}
          >
            <Text style={styles.navIcon}>{icon}</Text>
            <Text style={[styles.navText, activeTab === tab && styles.navTextActive]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef6f0' },
  topBar: {
    backgroundColor: '#14532d',
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  topBarTitle: { color: '#ffffff', fontSize: 20, fontWeight: '800', letterSpacing: 0.3 },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  logoutText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  errorBanner: {
    backgroundColor: '#fee2e2',
    padding: 12,
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
  },
  errorText: { color: '#b91c1c', fontWeight: '600', textAlign: 'center' },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderColor: '#dcebe0',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 14,
  },
  navBtnActive: { backgroundColor: '#dcfce7' },
  navIcon: { fontSize: 17, marginBottom: 2 },
  navText: { fontSize: 11, color: '#6b7c70', fontWeight: '600' },
  navTextActive: { color: '#15803d', fontWeight: '800' },
});
