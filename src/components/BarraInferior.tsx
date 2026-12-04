import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

const COR_ATIVA = '#8B5CF6';
const COR_INATIVA = '#9CA3AF';

const ROTAS_EQUIPAMENTOS = new Set([
  '/equipamentos',
  '/meucarrinho',
  '/pagamento',
]);

const ROTAS_CONTA = new Set([
  '/assinatura',
  '/editarcontato',
  '/alteraplano',
  '/cancelamento',
  '/cancelarprovado',
  '/cadastroconfirmado',
  '/acessesuaconta',
  '/esqueceusenha',
  '/novasenha',
  '/ajuda',
  '/cookies',
  '/politica',
  '/termosadesao',
]);

type AbaAtiva = 'inicio' | 'equipamentos' | 'conta';

function resolverAbaAtiva(pathname: string): AbaAtiva {
  const rotaNormalizada = pathname.replace(/\/+$/, '') || '/';

  if (ROTAS_EQUIPAMENTOS.has(rotaNormalizada)) {
    return 'equipamentos';
  }
  if (ROTAS_CONTA.has(rotaNormalizada)) {
    return 'conta';
  }
  return 'inicio';
}

export function BarraInferior() {
  const pathname = usePathname();
  const rotaAtual = pathname.replace(/\/+$/, '') || '/';
  const abaAtiva = resolverAbaAtiva(rotaAtual);

  const navegarPara = (destino: '/' | '/equipamentos' | '/assinatura') => {
    if (rotaAtual !== destino) {
      router.push(destino as any);
    }
  };

  return (
    <View style={styles.bottomNav}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navegarPara('/')}
        activeOpacity={0.7}
      >
        <Feather
          name="home"
          size={22}
          color={abaAtiva === 'inicio' ? COR_ATIVA : COR_INATIVA}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navegarPara('/equipamentos')}
        activeOpacity={0.7}
      >
        <MaterialCommunityIcons
          name="dumbbell"
          size={22}
          color={abaAtiva === 'equipamentos' ? COR_ATIVA : COR_INATIVA}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => navegarPara('/assinatura')}
        activeOpacity={0.7}
      >
        <Feather
          name="user"
          size={22}
          color={abaAtiva === 'conta' ? COR_ATIVA : COR_INATIVA}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    backgroundColor: '#0B0C10',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
  },
  navItem: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
