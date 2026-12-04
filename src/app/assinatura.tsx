import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Modal,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import { AvatarConta } from '../components/AvatarConta';
import { obterUsuarioAPI } from '../services/api';
import {
  atualizarUsuarioSessao,
  limparSessao,
  useSessao,
} from '../services/sessao';

export default function GerenciarAssinaturaScreen() {
  const [menuAberto, setMenuAberto] = useState(false);
  const { carregando, usuario } = useSessao();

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
        // Mantém os dados persistidos localmente se a atualização em segundo plano falhar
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

  const handleSair = async () => {
    await limparSessao();
    router.replace('/acessesuaconta?modo=login');
  };

  const assinaturaAtiva = usuario?.assinaturas?.find(
    (a) => a.status === 'ATIVA',
  );
  const assinaturaPendente = usuario?.assinaturas?.find(
    (a) => a.status === 'PENDENTE',
  );
  const assinaturaAtual =
    assinaturaAtiva ?? assinaturaPendente ?? usuario?.assinaturas?.[0];
  const planoAtual = assinaturaAtual?.plano ?? usuario?.plano ?? null;
  const statusAssinatura = assinaturaAtual?.status ?? 'SEM PLANO';
  const cancelamentoPendente = Boolean(
    assinaturaAtiva &&
      assinaturaPendente &&
      assinaturaAtiva.planoId === assinaturaPendente.planoId,
  );
  const precoPlano =
    planoAtual?.preco !== undefined
      ? `R$ ${Number(planoAtual.preco).toFixed(2).replace('.', ',')}`
      : 'R$ 0,00';
  const dataFimFormatada = assinaturaAtual?.dataFim
    ? new Date(assinaturaAtual.dataFim).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : 'A confirmar';

  if (carregando || !usuario) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingState}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      </SafeAreaView>
    );
  }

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
        {/* Voltar */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (router.canGoBack() ? router.back() : router.push('/' as any))}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={16} color="#7C3AED" />
          <Text style={styles.backText}>Minha conta</Text>
        </TouchableOpacity>

        {/* Título */}
        <Text style={styles.title}>Gerencie sua assinatura e informações</Text>
        <Text style={styles.subtitle}>
          Acesse os dados do seu plano, detalhes de acesso e opções de suporte em um só lugar.
        </Text>

        {/* Card 1: Conta logada */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Conta logada</Text>

          <AvatarConta usuario={usuario} />

          <Text style={styles.label}>Nome completo</Text>
          <Text style={styles.valueBold}>{usuario.nome}</Text>

          <Text style={styles.label}>CPF</Text>
          <Text style={styles.valueBold}>{usuario.cpf || 'Não informado'}</Text>

          <Text style={styles.label}>E-mail</Text>
          <Text style={styles.valueBold}>{usuario.email}</Text>

          <Text style={styles.label}>Telefone</Text>
          <Text style={styles.valueBold}>{usuario.telefone}</Text>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/editarcontato' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Editar dados</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Ir para a conta</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={handleSair}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutButtonText}>Sair da conta</Text>
          </TouchableOpacity>
        </View>

        {/* Card 2: Plano atual */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Plano atual</Text>
          <View style={styles.badgeActive}>
            <Text style={styles.badgeActiveText}>{statusAssinatura}</Text>
          </View>

          <Text style={styles.planHeading}>
            {planoAtual?.nome || 'Nenhum plano ativo'}
          </Text>
          <Text style={styles.cardDesc}>
            {planoAtual?.descricao ||
              'Escolha um plano para liberar todos os benefícios da RiseFit.'}
          </Text>

          {assinaturaPendente && (
            <View style={styles.pendingBanner}>
              <Text style={styles.pendingBannerText}>
                {cancelamentoPendente
                  ? 'Há uma solicitação de cancelamento em análise pela equipe.'
                  : `Solicitação pendente para o plano ${
                      assinaturaPendente.plano?.nome ||
                      `#${assinaturaPendente.planoId}`
                    }.`}
              </Text>
            </View>
          )}

          <Text style={styles.label}>Valor mensal</Text>
          <Text style={styles.pricePurple}>{precoPlano}</Text>

          <Text style={styles.label}>Próxima cobrança</Text>
          <Text style={styles.valueBold}>{dataFimFormatada}</Text>

          <Text style={styles.label}>Pagamento</Text>
          <Text style={styles.valueBold}>Cartão de crédito</Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/alteraplano' as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>Alterar plano</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/alteraplano' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Detalhes do plano</Text>
          </TouchableOpacity>
        </View>

        {/* Card 3: Segurança da conta */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Segurança da conta</Text>
          <View style={styles.badgeActive}>
            <Text style={styles.badgeActiveText}>ATIVO</Text>
          </View>

          <Text style={styles.label}>Autenticação</Text>
          <Text style={styles.valueBold}>Ativa</Text>

          <Text style={styles.label}>Dispositivos</Text>
          <Text style={styles.valueBold}>1 dispositivo</Text>

          <Text style={styles.label}>Último acesso</Text>
          <Text style={styles.valueBold}>Hoje, 09:42</Text>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/novasenha' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Atualizar segurança</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => Alert.alert('Histórico de acesso', 'Último acesso registrado hoje às 09:42.')}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Ver histórico</Text>
          </TouchableOpacity>
        </View>

        {/* Card 4: Suporte */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Suporte</Text>
          <View style={styles.badgeNeutral}>
            <Text style={styles.badgeNeutralText}>DISPONÍVEL</Text>
          </View>

          <Text style={styles.label}>Central de ajuda</Text>
          <Text style={styles.valueBold}>Disponível</Text>

          <Text style={styles.label}>Horário</Text>
          <Text style={styles.valueBold}>Seg–Sex 08h–18h</Text>

          <Text style={styles.label}>Canal</Text>
          <Text style={styles.valueBold}>Formulário de contato</Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/ajuda' as any)}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>Falar com suporte</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/ajuda' as any)}
            activeOpacity={0.7}
          >
            <Text style={styles.outlineButtonText}>Perguntas frequentes</Text>
          </TouchableOpacity>
        </View>

        {/* Card 5: Cancelar plano */}
        <View style={styles.card}>
          <View style={styles.badgeDanger}>
            <Text style={styles.badgeDangerText}>ATENÇÃO NECESSÁRIA</Text>
          </View>
          <Text style={styles.cardTitle}>Cancelar plano</Text>
          <Text style={styles.cardDesc}>
            Você pode solicitar uma revisão antes de confirmar a alteração. Veja os principais pontos da solicitação antes de seguir:
          </Text>

          <Text style={styles.bulletPoint}>• Você pode consultar os termos do plano antes.</Text>
          <Text style={styles.bulletPoint}>• Nenhuma alteração ocorre imediatamente sem revisão.</Text>
          <Text style={styles.bulletPoint}>• Você ainda pode manter seu plano atual.</Text>

          <View style={styles.nextStepsBox}>
            <Text style={styles.nextStepsTitle}>Próximos passos</Text>
            <TouchableOpacity
              style={styles.outlineButton}
              onPress={() =>
                Alert.alert(
                  'Plano mantido',
                  planoAtual?.nome
                    ? `Seu plano ${planoAtual.nome} continua mantido.`
                    : 'Você ainda não possui um plano ativo.',
                )
              }
              activeOpacity={0.7}
            >
              <Text style={styles.outlineButtonText}>Manter meu plano</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dangerButton}
              onPress={() => router.push('/cancelamento' as any)}
              activeOpacity={0.85}
            >
              <Text style={styles.dangerButtonText}>Solicitar cancelamento</Text>
            </TouchableOpacity>

            <Text style={styles.smallNote}>
              Encerramento de plano não é imediato sem revisão.
            </Text>
          </View>
        </View>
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
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoutButtonText: { fontSize: 13, fontWeight: '600', color: '#DC2626' },
  pendingBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  pendingBannerText: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 17,
  },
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
  subtitle: { fontSize: 13, color: '#6B7280', lineHeight: 18, marginBottom: 18 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardTitle: { fontSize: 17, fontWeight: 'bold', color: '#111827', marginBottom: 6 },
  cardDesc: { fontSize: 12, color: '#6B7280', lineHeight: 17, marginBottom: 10 },
  label: { fontSize: 12, color: '#6B7280', marginTop: 10 },
  valueBold: { fontSize: 14, fontWeight: 'bold', color: '#111827', marginTop: 2 },
  planHeading: { fontSize: 18, fontWeight: 'bold', color: '#111827', marginTop: 6 },
  pricePurple: { fontSize: 18, fontWeight: 'bold', color: '#7C3AED', marginTop: 2 },
  badgeActive: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  badgeActiveText: { fontSize: 10, fontWeight: 'bold', color: '#374151' },
  badgeNeutral: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  badgeNeutralText: { fontSize: 10, fontWeight: 'bold', color: '#4B5563' },
  badgeDanger: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
  },
  badgeDangerText: { fontSize: 10, fontWeight: 'bold', color: '#DC2626' },
  outlineButton: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: '#FFF',
  },
  outlineButtonText: { fontSize: 13, fontWeight: '600', color: '#111827' },
  primaryButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryButtonText: { fontSize: 14, fontWeight: 'bold', color: '#FFF' },
  bulletPoint: { fontSize: 12, color: '#374151', marginBottom: 6, lineHeight: 17 },
  nextStepsBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },
  nextStepsTitle: { fontSize: 13, fontWeight: 'bold', color: '#111827', marginBottom: 4 },
  dangerButton: {
    backgroundColor: '#DC2626',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  dangerButtonText: { fontSize: 14, fontWeight: 'bold', color: '#FFF' },
  smallNote: { fontSize: 11, color: '#6B7280', marginTop: 10, textAlign: 'center' },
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