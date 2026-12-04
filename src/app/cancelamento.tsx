import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import { criarAssinaturaAPI, obterUsuarioAPI } from '../services/api';
import { atualizarUsuarioSessao, useSessao } from '../services/sessao';

export default function CancelamentoScreen() {
  const { carregando, usuario } = useSessao();
  const [reason, setReason] = useState('Mudança de rotina');
  const [comments, setComments] = useState('');
  const [agree, setAgree] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    if (!carregando && !usuario) {
      router.replace('/acessesuaconta?modo=cadastro');
    }
  }, [carregando, usuario]);

  useEffect(() => {
    const usuarioId = usuario?.id;
    if (!usuarioId) return;

    let ativo = true;
    const sincronizar = async () => {
      try {
        const dados = await obterUsuarioAPI(usuarioId);
        if (ativo) {
          await atualizarUsuarioSessao(dados);
        }
      } catch {
        // Mantém dados da sessão local caso falhe
      }
    };

    void sincronizar();

    return () => {
      ativo = false;
    };
  }, [usuario?.id]);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const assinaturaAtiva = usuario?.assinaturas?.find(
    (a) => a.status === 'ATIVA',
  );
  const assinaturaPendente = usuario?.assinaturas?.find(
    (a) => a.status === 'PENDENTE',
  );
  const cancelamentoJaPendente = Boolean(
    assinaturaAtiva &&
      assinaturaPendente &&
      assinaturaAtiva.planoId === assinaturaPendente.planoId,
  );
  const planoAtivo = assinaturaAtiva?.plano ?? null;
  const valorMensal =
    planoAtivo?.preco !== undefined
      ? `R$ ${Number(planoAtivo.preco).toFixed(2).replace('.', ',')}`
      : 'R$ 0,00';

  const handleConfirmCancel = async () => {
    if (!usuario || cancelando || cancelamentoJaPendente) return;

    if (!assinaturaAtiva) {
      Alert.alert(
        'Sem assinatura ativa',
        'Nenhuma assinatura ativa foi encontrada para solicitar cancelamento.',
      );
      return;
    }

    if (!agree) {
      Alert.alert(
        'Confirmação necessária',
        'Marque a caixa confirmando que leu as condições de cancelamento.',
      );
      return;
    }

    try {
      setCancelando(true);
      await criarAssinaturaAPI({
        usuarioId: usuario.id,
        planoId: assinaturaAtiva.planoId,
        status: 'PENDENTE',
      });

      const dadosAtualizados = await obterUsuarioAPI(usuario.id);
      await atualizarUsuarioSessao(dadosAtualizados);
      router.replace('/cancelarprovado' as any);
    } catch (error) {
      Alert.alert(
        'Erro ao solicitar cancelamento',
        error instanceof Error
          ? error.message
          : 'Não foi possível enviar a solicitação de cancelamento.',
      );
    } finally {
      setCancelando(false);
    }
  };

  if (carregando || !usuario) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      </SafeAreaView>
    );
  }

  const reasons = [
    'Mudança de rotina',
    'Ajuste financeiro',
    'Treino por conta própria',
    'Outro motivo',
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Topo */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.push('/' as any)} activeOpacity={0.8}>
          <Image
            source={require('../../assets/risetoper.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setMenuAberto(true)} activeOpacity={0.7}>
          <Ionicons name="menu" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push('/assinatura' as any)}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#7C3AED" />
          <Text style={styles.backText}>Minha conta</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Solicitar cancelamento</Text>
        <Text style={styles.subtitle}>
          Revise os detalhes do seu plano antes de enviar a solicitação.
        </Text>

        {/* Card 1: Resumo da assinatura */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Resumo da assinatura</Text>

          <Text style={styles.label}>Plano atual</Text>
          <Text style={styles.valueBold}>
            {planoAtivo?.nome || 'Nenhuma assinatura ativa'}
          </Text>

          <Text style={styles.label}>Valor mensal</Text>
          <Text style={styles.valueBold}>{valorMensal}</Text>

          <Text style={styles.label}>Status</Text>
          <Text style={styles.valueBold}>
            {assinaturaAtiva ? 'Ativo' : 'Sem assinatura ativa'}
          </Text>

          <Text style={styles.label}>Efeito do cancelamento</Text>
          <Text style={styles.valueBold}>
            {cancelamentoJaPendente ? 'Em análise pela equipe' : 'Sujeito a aprovação'}
          </Text>
        </View>

        {/* Card 2: Motivo do cancelamento */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Motivo do cancelamento</Text>

          <Text style={styles.label}>Selecione um motivo</Text>
          <View style={styles.reasonsList}>
            {reasons.map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.reasonChip, reason === item && styles.reasonChipSelected]}
                onPress={() => setReason(item)}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.reasonText, reason === item && styles.reasonTextSelected]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Comentário adicional (opcional)</Text>
          <TextInput
            style={styles.textArea}
            placeholder="Conte-nos se desejar..."
            value={comments}
            onChangeText={setComments}
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Card 3: Confirmação */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Confirmação</Text>
          <Text style={styles.cardDesc}>
            A solicitação passa por análise. Consulte os termos de cancelamento e permanência antes de confirmar.
          </Text>

          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setAgree(!agree)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={agree ? 'checkbox' : 'square-outline'}
              size={20}
              color={agree ? '#7C3AED' : '#9CA3AF'}
            />
            <Text style={styles.checkboxLabel}>
              Li as condições e desejo enviar a solicitação de cancelamento
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.dangerButton,
            (!assinaturaAtiva || cancelamentoJaPendente || cancelando) &&
              styles.dangerButtonDisabled,
          ]}
          onPress={handleConfirmCancel}
          activeOpacity={0.85}
          disabled={!assinaturaAtiva || cancelamentoJaPendente || cancelando}
        >
          {cancelando ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.dangerButtonText}>
              {cancelamentoJaPendente
                ? 'Solicitação já enviada'
                : 'Confirmar solicitação de cancelamento'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/assinatura' as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.secondaryButtonText}>Manter meu plano</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Bottom Nav */}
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
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    backgroundColor: '#0F0F14',
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoImage: { width: 110, height: 26 },
  content: { padding: 20, paddingBottom: 40 },
  backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  backText: { color: '#7C3AED', marginLeft: 4, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#111827', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#6B7280', marginBottom: 18 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: '#111827', marginBottom: 10 },
  cardDesc: { fontSize: 12, color: '#6B7280', lineHeight: 17 },
  label: { fontSize: 12, color: '#6B7280', marginTop: 10, marginBottom: 4 },
  valueBold: { fontSize: 14, fontWeight: 'bold', color: '#111827' },
  reasonsList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  reasonChip: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFF',
  },
  reasonChipSelected: {
    borderColor: '#7C3AED',
    backgroundColor: '#F5F3FF',
  },
  reasonText: { fontSize: 12, color: '#374151', fontWeight: '500' },
  reasonTextSelected: { color: '#7C3AED', fontWeight: '700' },
  textArea: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    color: '#111827',
    minHeight: 86,
    textAlignVertical: 'top',
  },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  checkboxLabel: { fontSize: 12, color: '#4B5563', marginLeft: 8, flex: 1 },
  dangerButton: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  dangerButtonDisabled: {
    opacity: 0.6,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
  secondaryButton: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#374151', fontWeight: 'bold', fontSize: 14 },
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