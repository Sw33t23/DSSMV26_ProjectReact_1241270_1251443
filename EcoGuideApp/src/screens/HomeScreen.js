import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { getBadgeProgress } from '../domain/ecoRules';

export function HomeScreen({ user, onOpenLeaderboard }) {
  const totalPoints = Number(user?.total_points) || 0;
  const { current, next, progressRatio } = getBadgeProgress(totalPoints);

  return (
    <View>
      <Text style={styles.greeting}>🌱 Olá, {user?.username}!</Text>

      <View style={styles.heroCard}>
        <Text style={styles.heroLabel}>OS TEUS PONTOS</Text>
        <Text style={styles.pointsBig}>{totalPoints} pts</Text>
        <Text style={styles.heroSub}>Continua a reciclar para subir de nível 🌍</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Medalha Atual</Text>
        <Text style={styles.badgeTitle}>
          {current.icon} Nível {current.level}: {current.title}
        </Text>
        <Text style={styles.progressLabel}>
          {next
            ? `Progresso para o Nível ${next.level}: ${totalPoints}/${next.minPoints} pts`
            : 'Nível máximo atingido!'}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
        </View>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={onOpenLeaderboard}>
        <Text style={styles.primaryBtnText}>🏆 VER LEADERBOARD GLOBAL</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: '#14532d',
    textAlign: 'center',
    marginBottom: 16,
  },
  heroCard: {
    backgroundColor: '#166534',
    borderRadius: 20,
    padding: 22,
    marginBottom: 14,
    alignItems: 'center',
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  heroLabel: { fontSize: 12, color: '#bbf7d0', fontWeight: '700', letterSpacing: 1.2 },
  pointsBig: { fontSize: 40, fontWeight: '800', color: '#ffffff', marginTop: 6 },
  heroSub: { fontSize: 13, color: '#dcfce7', marginTop: 6 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  cardLabel: { fontSize: 13, color: '#6b7c70', textAlign: 'center', fontWeight: '600' },
  badgeTitle: { fontSize: 17, fontWeight: '800', color: '#14532d', textAlign: 'center', marginTop: 6 },
  progressLabel: { fontSize: 12, color: '#6b7c70', marginTop: 12, marginBottom: 6 },
  progressTrack: { height: 10, backgroundColor: '#e3efe6', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#22c55e', borderRadius: 999 },
  primaryBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14, letterSpacing: 0.4 },
});
