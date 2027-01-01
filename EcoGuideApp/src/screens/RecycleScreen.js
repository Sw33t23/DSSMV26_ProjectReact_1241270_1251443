import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {
  createRecycleRecord,
  updateRecycleRecord,
  deleteRecycleRecord,
} from '../flux/actions/recycleActions';

export function RecycleScreen({ selectedEcoponto, records, loading }) {
  const [sacksYellow, setSacksYellow] = useState('');
  const [sacksGreen, setSacksGreen] = useState('');
  const [sacksBlue, setSacksBlue] = useState('');

  const [editingRecord, setEditingRecord] = useState(null);
  const [editYellow, setEditYellow] = useState('');
  const [editGreen, setEditGreen] = useState('');
  const [editBlue, setEditBlue] = useState('');

  const handleSubmit = async () => {
    const ok = await createRecycleRecord({
      sacksYellow,
      sacksGreen,
      sacksBlue,
      ecopontoId: selectedEcoponto?.id || null,
    });

    if (ok) {
      setSacksYellow('');
      setSacksGreen('');
      setSacksBlue('');
      Alert.alert('Sucesso', 'Reciclagem registada e pontos atualizados!');
    }
  };

  const startEditing = (rec) => {
    setEditingRecord(rec);
    setEditYellow(String(rec.sacks_yellow ?? 0));
    setEditGreen(String(rec.sacks_green ?? 0));
    setEditBlue(String(rec.sacks_blue ?? 0));
  };

  const saveEdit = async () => {
    if (!editingRecord) return;
    const ok = await updateRecycleRecord(editingRecord, {
      sacksYellow: editYellow,
      sacksGreen: editGreen,
      sacksBlue: editBlue,
    });
    if (ok) {
      setEditingRecord(null);
    }
  };

  return (
    <View>
      <Text style={styles.sectionTitle}>♻️ Registar Reciclagem</Text>

      <View style={styles.ecopontoPill}>
        <Text style={styles.ecopontoPillText}>
          Ecoponto:{' '}
          {selectedEcoponto ? selectedEcoponto.name : 'Nenhum selecionado (opcional)'}
        </Text>
      </View>

      <View style={[styles.sackRow, styles.sackRowYellow]}>
        <Text style={styles.sackLabel}>🟡 Sacas Amarelas (Plástico/Metal) — 15 pts/saco</Text>
        <TextInput
          style={styles.sackInput}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="0"
          value={sacksYellow}
          onChangeText={setSacksYellow}
        />
      </View>

      <View style={[styles.sackRow, styles.sackRowGreen]}>
        <Text style={styles.sackLabel}>🟢 Sacas Verdes (Vidro) — 10 pts/saco</Text>
        <TextInput
          style={styles.sackInput}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="0"
          value={sacksGreen}
          onChangeText={setSacksGreen}
        />
      </View>

      <View style={[styles.sackRow, styles.sackRowBlue]}>
        <Text style={styles.sackLabel}>🔵 Sacas Azuis (Papel/Cartão) — 5 pts/saco</Text>
        <TextInput
          style={styles.sackInput}
          keyboardType="number-pad"
          maxLength={3}
          placeholder="0"
          value={sacksBlue}
          onChangeText={setSacksBlue}
        />
      </View>

      {loading && <ActivityIndicator style={{ marginVertical: 8 }} />}

      <TouchableOpacity
        style={[styles.primaryBtn, loading && styles.btnDisabled]}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.primaryBtnText}>SUBMETER E GANHAR PONTOS</Text>
      </TouchableOpacity>

      <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Os Teus Registos</Text>

      {records.length === 0 ? (
        <Text style={styles.emptyText}>Ainda não tens registos de reciclagem.</Text>
      ) : (
        records.map((rec) => {
          const isEditing = editingRecord?.id === rec.id;
          return (
            <View key={rec.id} style={styles.listItem}>
              {isEditing ? (
                <View>
                  <Text style={styles.itemTitle}>Editar Sacos (Amarelo / Verde / Azul)</Text>
                  <View style={styles.editRow}>
                    <TextInput
                      style={styles.editInput}
                      keyboardType="number-pad"
                      maxLength={3}
                      value={editYellow}
                      onChangeText={setEditYellow}
                    />
                    <TextInput
                      style={styles.editInput}
                      keyboardType="number-pad"
                      maxLength={3}
                      value={editGreen}
                      onChangeText={setEditGreen}
                    />
                    <TextInput
                      style={styles.editInput}
                      keyboardType="number-pad"
                      maxLength={3}
                      value={editBlue}
                      onChangeText={setEditBlue}
                    />
                  </View>
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.smallBtn, loading && styles.btnDisabled]}
                      onPress={saveEdit}
                      disabled={loading}
                    >
                      <Text style={styles.smallBtnText}>Guardar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: '#6b7280' }]}
                      onPress={() => setEditingRecord(null)}
                    >
                      <Text style={styles.smallBtnText}>Cancelar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>
                      🟡 {rec.sacks_yellow} | 🟢 {rec.sacks_green} | 🔵 {rec.sacks_blue}
                    </Text>
                    <Text style={styles.itemSub}>
                      +{rec.points_earned} pts{' '}
                      {rec.ecopontos?.name ? `• ${rec.ecopontos.name}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.smallBtn, loading && styles.btnDisabled]}
                    onPress={() => startEditing(rec)}
                    disabled={loading}
                  >
                    <Text style={styles.smallBtnText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.smallBtn, styles.deleteBtn, loading && styles.btnDisabled]}
                    disabled={loading}
                    onPress={() =>
                      Alert.alert(
                        'Apagar registo',
                        `Apagar este registo de ${rec.points_earned} pts? Os pontos são retirados do teu total.`,
                        [
                          { text: 'Cancelar', style: 'cancel' },
                          {
                            text: 'Apagar',
                            style: 'destructive',
                            onPress: () => deleteRecycleRecord(rec),
                          },
                        ]
                      )
                    }
                  >
                    <Text style={styles.smallBtnText}>Apagar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 19, fontWeight: '800', color: '#14532d', marginBottom: 12 },
  ecopontoPill: {
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  ecopontoPillText: { color: '#166534', fontWeight: '700', fontSize: 13 },
  sackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 10,
    borderLeftWidth: 6,
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  sackRowYellow: { borderLeftColor: '#eab308' },
  sackRowGreen: { borderLeftColor: '#22c55e' },
  sackRowBlue: { borderLeftColor: '#3b82f6' },
  sackLabel: { fontSize: 14, fontWeight: '600', color: '#1f2937', flex: 1 },
  sackInput: {
    width: 64,
    borderWidth: 1,
    borderColor: '#dcebe0',
    borderRadius: 12,
    paddingVertical: 8,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '800',
    backgroundColor: '#f3f8f4',
    color: '#14231a',
  },
  primaryBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14, letterSpacing: 0.4 },
  btnDisabled: { opacity: 0.5 },
  emptyText: { textAlign: 'center', color: '#6b7c70', marginTop: 10 },
  listItem: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  itemTitle: { fontSize: 15, fontWeight: '700', color: '#14231a' },
  itemSub: { fontSize: 13, color: '#16a34a', fontWeight: '700', marginTop: 3 },
  editRow: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 10 },
  editInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dcebe0',
    borderRadius: 10,
    paddingVertical: 8,
    textAlign: 'center',
    backgroundColor: '#f3f8f4',
    fontWeight: '700',
  },
  actionRow: { flexDirection: 'row', gap: 8 },
  smallBtn: {
    backgroundColor: '#2563eb',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginLeft: 6,
  },
  deleteBtn: { backgroundColor: '#dc2626' },
  smallBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
});
