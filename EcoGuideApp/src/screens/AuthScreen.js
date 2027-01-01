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
        <Text style={styles.topBarTitle}>EcoGuide</Text>
      </View>

      <View style={styles.body}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  topBar: {
    backgroundColor: '#1f2421',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  topBarTitle: { color: '#ffffff', fontSize: 18, fontWeight: '700' },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  header: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2f3e34',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: '#9ca3af',
    paddingVertical: 10,
    fontSize: 16,
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: '#2e9e5b',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  btnDisabled: { opacity: 0.5 },
  secondaryBtn: {
    backgroundColor: '#e5e7eb',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#1f2937', fontWeight: '700', fontSize: 13 },
  errorText: { color: '#b91c1c', fontWeight: '600', textAlign: 'center', marginBottom: 10 },
});