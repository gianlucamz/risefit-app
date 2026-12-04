import { Ionicons } from '@expo/vector-icons';
import { BarraInferior } from '../components/BarraInferior';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const EXPLORE_LINKS = ['Mais vendidos', 'Novidades na RiseFit', 'Produtos em Alta'];
const CATEGORY_LINKS = ['Roupas', 'Suplementos', 'Acessórios', 'Calçados', 'Bolsas e mochilas'];
const SETTINGS_LINKS = ['Faça seu login', 'Contato', 'Minha conta'];

export default function PoliticaPrivacidadeScreen() {
  const [menuAberto, setMenuAberto] = useState(false);

  const irPara = (rota: string) => {
    setMenuAberto(false);
    router.push(rota as any);
  };

  const handleSettingsLink = (label: string) => {
    setMenuAberto(false);
    if (label === 'Faça seu login') {
      router.push('/acessesuaconta' as any);
    } else if (label === 'Contato') {
      router.push('/ajuda' as any);
    } else if (label === 'Minha conta') {
      router.push('/assinatura' as any);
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

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContainer}>
          {/* Voltar */}
          <TouchableOpacity
            style={styles.backRow}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={16} color="#7C3AED" />
            <Text style={styles.backText}>Voltar</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Política de Privacidade</Text>
          <Text style={styles.subtitle}>
            Como a RiseFit trata dados pessoais de alunos, visitantes e clientes da loja.
          </Text>

          {/* Card 1: Dados que podemos coletar */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Dados que podemos coletar</Text>
            <Text style={styles.paragraph}>
              Podemos coletar dados de identificação e contato informados por você (como nome, e-mail, telefone e CPF), além de informações necessárias para matrícula, treinos, compras e atendimento.
            </Text>
            <Text style={styles.paragraphLast}>
              O escopo exato dos dados pode variar conforme a funcionalidade utilizada na plataforma.
            </Text>
          </View>

          {/* Card 2: Finalidades do tratamento */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Finalidades do tratamento</Text>
            <Text style={styles.paragraph}>
              Utilizamos seus dados para gerenciar sua conta, organizar o acesso aos treinos e serviços contratados, processar pedidos e responder solicitações de suporte.
            </Text>
            <Text style={styles.paragraphLast}>
              Também podemos usar informações para segurança, prevenção a fraudes e cumprimento de obrigações legais.
            </Text>
          </View>

          {/* Card 3: Compartilhamento e retenção */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Compartilhamento e retenção</Text>
            <Text style={styles.paragraph}>
              Dados podem ser compartilhados com prestadores de serviço essenciais à operação (como meios de pagamento, logística ou infraestrutura) e autoridades competentes quando exigido por lei.
            </Text>
            <Text style={styles.paragraphLast}>
              As informações são mantidas pelo tempo necessário às finalidades descritas ou conforme prazos legais aplicáveis.
            </Text>
          </View>

          {/* Card 4: Seus direitos e contato */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Seus direitos e contato</Text>
            <Text style={styles.paragraph}>
              Você pode solicitar confirmação de tratamento, acesso, correção ou informações sobre seus dados pessoais nos termos da legislação aplicável.
            </Text>
            <Text style={styles.paragraph}>
              Para dúvidas ou solicitações de privacidade, fale com a equipe pelos canais oficiais da RiseFit.
            </Text>

            <View style={styles.linksColumn}>
              <TouchableOpacity
                onPress={() => router.push('/termosadesao' as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.linkPurple}>Termos e Condições</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/cookies' as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.linkPurple}>Política de Cookies</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/ajuda' as any)}
                activeOpacity={0.7}
              >
                <Text style={styles.linkPurple}>Fale com a equipe</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonText}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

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
              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Explorar</Text>
                {EXPLORE_LINKS.map((label) => (
                  <TouchableOpacity
                    key={label}
                    style={styles.drawerLink}
                    onPress={() => irPara('/explore')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.drawerDivider} />

              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Categorias</Text>
                {CATEGORY_LINKS.map((label) => (
                  <TouchableOpacity
                    key={label}
                    style={styles.drawerLink}
                    onPress={() => irPara('/equipamentos')}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.drawerDivider} />

              <View style={styles.drawerSection}>
                <Text style={styles.drawerSectionTitle}>Configurações</Text>
                {SETTINGS_LINKS.map((label) => (
                  <TouchableOpacity
                    key={label}
                    style={styles.drawerLink}
                    onPress={() => handleSettingsLink(label)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.drawerLinkText}>{label}</Text>
                  </TouchableOpacity>
                ))}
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
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 28,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginBottom: 14,
  },
  backText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 10,
  },
  paragraphLast: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 0,
  },
  linksColumn: {
    marginTop: 6,
    gap: 10,
  },
  linkPurple: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7C3AED',
  },
  secondaryButton: {
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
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