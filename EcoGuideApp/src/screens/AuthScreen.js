import React, { useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { login, register } from '../flux/actions/authActions';
import { clearError } from '../flux/actions/appActions';

export function AuthScreen({ loading, error, onAuthenticated }) {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async () => {
    const ok = isRegisterMode
      ? await register(username, password)
      : await login(username, password);

    if (ok) {
      setPassword('');
      onAuthenticated();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>🌱 EcoGuide</Text>
      </View>

      <View style={styles.body}>
       <View style={styles.card}>
        <Text style={styles.header}>
          🌱 {isRegisterMode ? 'Criar Conta - EcoGuide' : 'EcoGuide Login'}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Nome de Utilizador"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />

        <TextInput
          style={styles.input}
          placeholder="Palavra-passe"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {error && <Text style={styles.errorText}>{error}</Text>}
        {loading && <ActivityIndicator style={{ marginBottom: 12 }} />}

        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.btnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.primaryBtnText}>
            {isRegisterMode ? 'REGISTAR E ENTRAR' : 'ENTRAR NA APLICAÇÃO'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => {
            clearError();
            setIsRegisterMode(!isRegisterMode);
          }}
        >
          <Text style={styles.secondaryBtnText}>
            {isRegisterMode ? 'JÁ TENS CONTA? FAZ LOGIN' : 'NÃO TENS CONTA? CRIAR CONTA'}
          </Text>
        </TouchableOpacity>
       </View>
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
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  topBarTitle: { color: '#ffffff', fontSize: 20, fontWeight: '800' },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#14532d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    fontSize: 22,
    fontWeight: '800',
    color: '#14532d',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#f3f8f4',
    borderWidth: 1,
    borderColor: '#dcebe0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    marginBottom: 14,
    color: '#14231a',
  },
  primaryBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14, letterSpacing: 0.4 },
  btnDisabled: { opacity: 0.5 },
  secondaryBtn: {
    backgroundColor: '#eef6f0',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#166534', fontWeight: '700', fontSize: 13 },
  errorText: { color: '#b91c1c', fontWeight: '600', textAlign: 'center', marginBottom: 10 },
});
