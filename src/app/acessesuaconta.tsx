import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { cadastrarUsuarioAPI, loginAPI } from '../services/api';
import { salvarSessao } from '../services/sessao';
import { BarraInferior } from '../components/BarraInferior';

type ModoAuth = 'login' | 'cadastro';

function converterDataNascimentoParaISO(valor: string): string | null {
  const limpo = valor.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    const data = new Date(`${limpo}T00:00:00.000Z`);
    return Number.isNaN(data.getTime()) ? null : limpo;
  }

  const matchBr = limpo.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (matchBr) {
    const [, dia, mes, ano] = matchBr;
    const iso = `${ano}-${mes}-${dia}`;
    const data = new Date(`${iso}T00:00:00.000Z`);
    if (
      Number.isNaN(data.getTime()) ||
      data.getUTCFullYear() !== Number(ano) ||
      data.getUTCMonth() + 1 !== Number(mes) ||
      data.getUTCDate() !== Number(dia)
    ) {
      return null;
    }
    return iso;
  }

  return null;
}

export default function AcesseSuaContaScreen() {
  const params = useLocalSearchParams<{ modo?: string }>();
  const [modoSelecionado, setModoSelecionado] = useState<ModoAuth | null>(null);
  const modo: ModoAuth =
    modoSelecionado ?? (params.modo === 'cadastro' ? 'cadastro' : 'login');

  // Estados Login
  const [identificador, setIdentificador] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [lembrarAcesso, setLembrarAcesso] = useState(false);

  // Estados Cadastro
  const [nome, setNome] = useState('');
  const [emailCadastro, setEmailCadastro] = useState('');
  const [telefone, setTelefone] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [cpf, setCpf] = useState('');
  const [senhaCadastro, setSenhaCadastro] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenhaCadastro, setMostrarSenhaCadastro] = useState(false);

  const [carregando, setCarregando] = useState(false);
  const [erroMensagem, setErroMensagem] = useState<string | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);

  const alternarModo = (novoModo: ModoAuth) => {
    setErroMensagem(null);
    setModoSelecionado(novoModo);
  };

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const handleEntrar = async () => {
    if (!identificador.trim() || !senha.trim()) {
      const msg = 'Preencha seu e-mail ou CPF e sua senha para entrar.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    try {
      setCarregando(true);
      setErroMensagem(null);
      const resposta = await loginAPI({
        identificador: identificador.trim(),
        senha,
      });

      await salvarSessao(resposta.usuario, resposta.token ?? null);
      router.replace('/');
    } catch (error) {
      const mensagem =
        error instanceof Error
          ? error.message
          : 'Não foi possível realizar o login.';
      setErroMensagem(mensagem);
      Alert.alert('Erro ao entrar', mensagem);
    } finally {
      setCarregando(false);
    }
  };

  const handleCadastrar = async () => {
    const nomeLimpo = nome.trim();
    const emailLimpo = emailCadastro.trim().toLowerCase();
    const telefoneLimpo = telefone.trim();
    const cpfLimpo = cpf.trim();
    const dataIso = converterDataNascimentoParaISO(dataNascimento);

    if (!nomeLimpo) {
      const msg = 'Informe seu nome completo.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    if (!emailLimpo || !emailLimpo.includes('@')) {
      const msg = 'Informe um e-mail válido.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    if (!telefoneLimpo) {
      const msg = 'Informe seu telefone para contato.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    if (!dataIso) {
      const msg =
        'Informe a data de nascimento válida no formato DD/MM/AAAA ou AAAA-MM-DD.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    if (senhaCadastro.length < 8) {
      const msg = 'A senha deve ter no mínimo 8 caracteres.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    if (senhaCadastro !== confirmarSenha) {
      const msg = 'A confirmação de senha não confere.';
      setErroMensagem(msg);
      Alert.alert('Atenção', msg);
      return;
    }

    try {
      setCarregando(true);
      setErroMensagem(null);

      const usuarioCriado = await cadastrarUsuarioAPI({
        nome: nomeLimpo,
        email: emailLimpo,
        senha: senhaCadastro,
        dataNascimento: dataIso,
        telefone: telefoneLimpo,
        ...(cpfLimpo ? { cpf: cpfLimpo } : {}),
        cargo: 'ALUNO',
      });

      try {
        const loginResposta = await loginAPI({
          identificador: emailLimpo,
          senha: senhaCadastro,
        });
        await salvarSessao(loginResposta.usuario, loginResposta.token ?? null);
      } catch {
        await salvarSessao(usuarioCriado, null);
      }

      router.replace('/cadastroconfirmado');
    } catch (error) {
      const mensagem =
        error instanceof Error
          ? error.message
          : 'Não foi possível concluir seu cadastro.';
      setErroMensagem(mensagem);
      Alert.alert('Erro no cadastro', mensagem);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Barra superior */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.push('/')} activeOpacity={0.8}>
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.topLogo}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMenuAberto(true)}
          style={styles.menuButton}
          activeOpacity={0.7}
        >
          <Ionicons name="menu" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formContainer}>
            <View style={styles.brandHeader}>
              <Image
                source={require('../../assets/riseroxo.png')}
                style={styles.brandLogo}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.title}>
              {modo === 'cadastro' ? 'Crie sua conta' : 'Acesse sua conta'}
            </Text>
            <Text style={styles.subtitle}>
              {modo === 'cadastro'
                ? 'Cadastre-se para acompanhar seus treinos e seu plano.'
                : 'Entre para acompanhar seus treinos e seu plano.'}
            </Text>

            {erroMensagem && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{erroMensagem}</Text>
              </View>
            )}

            {modo === 'login' ? (
              <>
                {/* Campo E-mail ou CPF */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>E-mail ou CPF</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Digite seu e-mail ou CPF"
                    placeholderTextColor="#9CA3AF"
                    value={identificador}
                    onChangeText={setIdentificador}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!carregando}
                  />
                </View>

                {/* Campo Senha */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Senha</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Digite sua senha"
                      placeholderTextColor="#9CA3AF"
                      value={senha}
                      onChangeText={setSenha}
                      secureTextEntry={!mostrarSenha}
                      autoCapitalize="none"
                      editable={!carregando}
                    />
                    <TouchableOpacity
                      onPress={() => setMostrarSenha((prev) => !prev)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.showPasswordText}>
                        {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Lembrar acesso */}
                <TouchableOpacity
                  style={styles.rememberRow}
                  onPress={() => setLembrarAcesso((prev) => !prev)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[styles.checkbox, lembrarAcesso && styles.checkboxChecked]}
                  >
                    {lembrarAcesso && (
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    )}
                  </View>
                  <Text style={styles.rememberText}>Lembrar acesso</Text>
                </TouchableOpacity>

                {/* Rota para Esqueceu sua senha */}
                <TouchableOpacity
                  style={styles.forgotButton}
                  onPress={() => router.push('/esqueceusenha')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.linkPurple}>Esqueci minha senha</Text>
                </TouchableOpacity>

                {/* Botão principal Entrar */}
                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    carregando && styles.primaryButtonDisabled,
                  ]}
                  onPress={handleEntrar}
                  activeOpacity={0.85}
                  disabled={carregando}
                >
                  {carregando ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Entrar</Text>
                  )}
                </TouchableOpacity>

                {/* Rodapé do formulário */}
                <View style={styles.signupBox}>
                  <Text style={styles.signupPrompt}>Ainda não tem uma conta?</Text>
                  <TouchableOpacity
                    onPress={() => alternarModo('cadastro')}
                    activeOpacity={0.7}
                    disabled={carregando}
                  >
                    <Text style={styles.linkPurple}>Cadastrar-se na RiseFit →</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Nome completo</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Digite seu nome completo"
                    placeholderTextColor="#9CA3AF"
                    value={nome}
                    onChangeText={setNome}
                    editable={!carregando}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>E-mail</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="voce@exemplo.com"
                    placeholderTextColor="#9CA3AF"
                    value={emailCadastro}
                    onChangeText={setEmailCadastro}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!carregando}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Telefone</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="(11) 99999-9999"
                    placeholderTextColor="#9CA3AF"
                    value={telefone}
                    onChangeText={setTelefone}
                    keyboardType="phone-pad"
                    editable={!carregando}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Data de nascimento</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="DD/MM/AAAA"
                    placeholderTextColor="#9CA3AF"
                    value={dataNascimento}
                    onChangeText={setDataNascimento}
                    keyboardType="numbers-and-punctuation"
                    editable={!carregando}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>CPF (opcional)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="000.000.000-00"
                    placeholderTextColor="#9CA3AF"
                    value={cpf}
                    onChangeText={setCpf}
                    keyboardType="numeric"
                    editable={!carregando}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Senha (mínimo 8 caracteres)</Text>
                  <View style={styles.passwordWrapper}>
                    <TextInput
                      style={styles.passwordInput}
                      placeholder="Crie uma senha"
                      placeholderTextColor="#9CA3AF"
                      value={senhaCadastro}
                      onChangeText={setSenhaCadastro}
                      secureTextEntry={!mostrarSenhaCadastro}
                      autoCapitalize="none"
                      editable={!carregando}
                    />
                    <TouchableOpacity
                      onPress={() => setMostrarSenhaCadastro((prev) => !prev)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.showPasswordText}>
                        {mostrarSenhaCadastro ? 'Ocultar' : 'Mostrar'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Confirmar senha</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Repita sua senha"
                    placeholderTextColor="#9CA3AF"
                    value={confirmarSenha}
                    onChangeText={setConfirmarSenha}
                    secureTextEntry={!mostrarSenhaCadastro}
                    autoCapitalize="none"
                    editable={!carregando}
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    carregando && styles.primaryButtonDisabled,
                  ]}
                  onPress={handleCadastrar}
                  activeOpacity={0.85}
                  disabled={carregando}
                >
                  {carregando ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Criar conta</Text>
                  )}
                </TouchableOpacity>

                <View style={styles.signupBox}>
                  <Text style={styles.signupPrompt}>Já tem uma conta?</Text>
                  <TouchableOpacity
                    onPress={() => alternarModo('login')}
                    activeOpacity={0.7}
                    disabled={carregando}
                  >
                    <Text style={styles.linkPurple}>Entrar na RiseFit →</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Barra inferior */}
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
                  onPress={() => {
                    setMenuAberto(false);
                    alternarModo('login');
                  }}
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
    backgroundColor: '#F3F4F6',
  },
  flex: {
    flex: 1,
  },
  topBar: {
    height: 52,
    backgroundColor: '#111113',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLogo: {
    width: 110,
    height: 26,
  },
  menuButton: {
    padding: 4,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  formContainer: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  brandLogo: {
    width: 210,
    height: 54,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  input: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#111827',
  },
  passwordWrapper: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
    paddingRight: 10,
  },
  showPasswordText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 14,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  rememberText: {
    fontSize: 13,
    color: '#4B5563',
  },
  forgotButton: {
    alignSelf: 'flex-start',
    marginBottom: 18,
  },
  linkPurple: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },
  primaryButton: {
    height: 48,
    backgroundColor: '#7C3AED',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  signupBox: {
    alignItems: 'center',
    gap: 4,
  },
  signupPrompt: {
    fontSize: 13,
    color: '#4B5563',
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
