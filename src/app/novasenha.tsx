import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Image,
  SafeAreaView,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import { atualizarUsuarioAPI } from '../services/api';
import { atualizarUsuarioSessao, useSessao } from '../services/sessao';

export default function ResetPasswordScreen() {
  const { usuario } = useSessao();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const handleSavePassword = async () => {
    if (usuario && !currentPassword.trim()) {
      Alert.alert('Senha atual', 'Informe sua senha atual para continuar.');
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert('Senha curta', 'Use pelo menos 8 caracteres, com letras e números.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Senhas diferentes', 'A confirmação da senha deve ser igual à nova senha.');
      return;
    }

    if (usuario) {
      try {
        setSalvando(true);
        const atualizado = await atualizarUsuarioAPI(usuario.id, {
          senhaAtual: currentPassword,
          novaSenha: newPassword,
        });
        await atualizarUsuarioSessao(atualizado);

        Alert.alert('Senha atualizada', 'Sua nova senha foi salva com sucesso!', [
          {
            text: 'Voltar para Minha conta',
            onPress: () =>
              router.canGoBack()
                ? router.back()
                : router.replace('/assinatura' as any),
          },
        ]);
      } catch (error) {
        Alert.alert(
          'Erro ao atualizar senha',
          error instanceof Error
            ? error.message
            : 'Não foi possível atualizar sua senha.',
        );
      } finally {
        setSalvando(false);
      }
      return;
    }

    Alert.alert('Senha atualizada', 'Sua nova senha foi registrada!', [
      {
        text: 'Ir para o login',
        onPress: () => router.replace('/acessesuaconta?modo=login' as any),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push('/' as any)} activeOpacity={0.8}>
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.topLogo}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => setMenuAberto(true)}
          activeOpacity={0.7}
        >
          <Feather name="menu" size={24} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Logo Central */}
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.centerLogo}
            resizeMode="contain"
          />

          <Text style={styles.title}>
            {usuario ? 'Atualizar senha' : 'Crie uma nova senha'}
          </Text>
          <Text style={styles.subtitle}>
            {usuario
              ? 'Informe sua senha atual e defina uma nova senha para sua conta.'
              : 'Escolha uma senha que você ainda não usou nesta conta.'}
          </Text>

          {usuario && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Senha atual</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="Digite sua senha atual"
                  placeholderTextColor="#9ca3af"
                  secureTextEntry={!showCurrentPassword}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  autoCapitalize="none"
                  editable={!salvando}
                />
                <TouchableOpacity
                  style={styles.toggleButton}
                  onPress={() => setShowCurrentPassword((prev) => !prev)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.toggleText}>
                    {showCurrentPassword ? 'Ocultar' : 'Mostrar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Campo: Nova senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nova senha</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Digite sua nova senha"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showNewPassword}
                value={newPassword}
                onChangeText={setNewPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.toggleButton}
                onPress={() => setShowNewPassword(!showNewPassword)}
                activeOpacity={0.7}
              >
                <Text style={styles.toggleText}>
                  {showNewPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.helperText}>
            Use pelo menos 8 caracteres, com letras e números.
          </Text>

          {/* Campo: Confirme a nova senha */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirme a nova senha</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Repita sua nova senha"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showConfirmPassword}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.toggleButton}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                activeOpacity={0.7}
              >
                <Text style={styles.toggleText}>
                  {showConfirmPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botão Principal */}
          <TouchableOpacity
            style={[styles.submitButton, salvando && styles.submitButtonDisabled]}
            onPress={() => void handleSavePassword()}
            activeOpacity={0.85}
            disabled={salvando}
          >
            {salvando ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>Salvar nova senha</Text>
            )}
          </TouchableOpacity>

          {/* Link Voltar */}
          <TouchableOpacity
            style={styles.backLinkContainer}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/' as any);
              }
            }}
            activeOpacity={0.7}
          >
            <Text style={styles.backLinkText}>Voltar para o login</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Navigation Bar */}
      <BarraInferior />

      {/* Barra lateral abrindo pela direita */}
      <Modal
        visible={menuAberto}
        animationType="fade"
        transparent
        onRequestClose={() => setMenuAberto(false)}
      >
        <View style={styles.drawerOverlay}>
          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={() => setMenuAberto(false)}
          />

          <SafeAreaView style={styles.drawerPanel}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Explorar */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Explorar</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Mais vendidos</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Novidades na RiseFit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Produtos em Alta</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              {/* Categorias */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Categorias</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Roupas</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Suplementos</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Acessórios</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Calçados</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/equipamentos')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Bolsas e mochilas</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              {/* Configurações */}
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Configurações</Text>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/acessesuaconta')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Faça seu login</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/ajuda')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Contato</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.drawerLink}
                  onPress={() => irPara('/assinatura')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.drawerLinkText}>Minha conta</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0d0914',
  },
  topBar: {
    backgroundColor: '#0d0914',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  topLogo: {
    width: 110,
    height: 26,
  },
  menuButton: {
    padding: 4,
  },
  keyboardAvoiding: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingTop: 36,
    paddingBottom: 24,
  },
  centerLogo: {
    width: 190,
    height: 48,
    alignSelf: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    lineHeight: 22,
    marginBottom: 28,
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    paddingRight: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: '#111827',
  },
  toggleButton: {
    paddingLeft: 8,
    paddingVertical: 4,
  },
  toggleText: {
    color: '#8b5cf6',
    fontSize: 13,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 18,
    marginTop: -6,
    marginBottom: 20,
  },
  submitButton: {
    backgroundColor: '#7c3aed',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 22,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  backLinkContainer: {
    alignSelf: 'flex-start',
  },
  backLinkText: {
    color: '#8b5cf6',
    fontSize: 15,
    fontWeight: '500',
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawerPanel: {
    width: 265,
    backgroundColor: '#FFFFFF',
    height: '100%',
    borderLeftWidth: 1,
    borderLeftColor: '#E5E7EB',
  },
  drawerSection: {
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  drawerSectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 14,
  },
  drawerLink: {
    paddingVertical: 9,
  },
  drawerLinkText: {
    fontSize: 15,
    fontWeight: '400',
    color: '#374151',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: '#D1D5DB',
    width: '100%',
  },
});