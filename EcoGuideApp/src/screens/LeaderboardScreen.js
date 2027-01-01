import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function LeaderboardScreen({ leaderboard, currentUserId }) {
  return (
    <View>
      <Text style={styles.sectionTitle}>🏆 Leaderboard Global</Text>
      {leaderboard.length === 0 && (
        <Text style={styles.emptyText}>Ainda não há utilizadores no ranking.</Text>
      )}
      {leaderboard.map((u, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}º`;
        const isMe = u.id === currentUserId;
        return (
          <View key={u.id} style={[styles.listItem, isMe && styles.listItemSelected]}>
            <Text style={styles.itemTitle}>
              {medal} {u.username} — {u.total_points ?? 0} pts
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1b3a28', marginBottom: 12 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 13,
    borderRadius: 10,
    marginBottom: 8,
  },
  listItemSelected: { borderWidth: 1.5, borderColor: '#2e9e5b', backgroundColor: '#f0fdf4' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#111827' },
  emptyText: { textAlign: 'center', color: '#6b7280', marginTop: 10 },
});