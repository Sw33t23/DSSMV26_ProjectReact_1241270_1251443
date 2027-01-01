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
        <Text style={styles.topBarTitle}>EcoGuide</Text>
        <TouchableOpacity onPress={() => logout()}>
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
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('home')}>
          <Text style={[styles.navText, activeTab === 'home' && styles.navTextActive]}>Início</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('ecopontos')}>
          <Text style={[styles.navText, activeTab === 'ecopontos' && styles.navTextActive]}>
            Ecopontos
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('recycle')}>
          <Text style={[styles.navText, activeTab === 'recycle' && styles.navTextActive]}>
            Reciclar
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => setActiveTab('badges')}>
          <Text style={[styles.navText, activeTab === 'badges' && styles.navTextActive]}>
            Medalhas
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.navBtn}
          onPress={() => {
            fetchLeaderboard();
            setActiveTab('leaderboard');
          }}
        >
          <Text style={[styles.navText, activeTab === 'leaderboard' && styles.navTextActive]}>
            Ranking
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f5' },
  topBar: {
    backgroundColor: '#1f2421',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topBarTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  logoutText: { color: '#f87171', fontWeight: '700', fontSize: 14 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  errorBanner: {
    backgroundColor: '#fee2e2',
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
  },
  errorText: { color: '#b91c1c', fontWeight: '600', textAlign: 'center' },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 10,
  },
  navBtn: { flex: 1, alignItems: 'center' },
  navText: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  navTextActive: { color: '#2e9e5b', fontWeight: '800' },
});
