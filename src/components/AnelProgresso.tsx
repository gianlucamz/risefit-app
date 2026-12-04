import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AnelProgressoProps {
  concluidos: number;
  meta: number;
  tamanho?: number;
  espessura?: number;
}

export function calcularPercentualProgresso(
  concluidos: number,
  meta: number,
): number {
  if (!Number.isFinite(meta) || meta <= 0) return 0;
  if (!Number.isFinite(concluidos) || concluidos <= 0) return 0;
  return Math.min(100, Math.round((concluidos / meta) * 100));
}

export function AnelProgresso({
  concluidos,
  meta,
  tamanho = 84,
  espessura = 9,
}: AnelProgressoProps) {
  const percentual = calcularPercentualProgresso(concluidos, meta);
  const corAtiva = percentual >= 100 ? '#059669' : '#7C3AED';
  const metade = tamanho / 2;
  const raio = metade;

  const anguloDireito =
    percentual <= 50
      ? -135 + (percentual / 50) * 180
      : 45;
  const anguloEsquerdo =
    percentual > 50
      ? -135 + ((percentual - 50) / 50) * 180
      : -135;

  return (
    <View style={[styles.container, { width: tamanho, height: tamanho }]}>
      {/* Trilha cinza de fundo */}
      <View
        style={[
          styles.track,
          {
            width: tamanho,
            height: tamanho,
            borderRadius: raio,
            borderWidth: espessura,
          },
        ]}
      />

      {/* Metade direita (0% a 50%) */}
      {percentual > 0 && (
        <View
          style={[
            styles.halfMask,
            { left: metade, width: metade, height: tamanho },
          ]}
        >
          <View
            style={[
              styles.semiCircle,
              {
                left: -metade,
                width: tamanho,
                height: tamanho,
                borderRadius: raio,
                borderWidth: espessura,
                borderTopColor: corAtiva,
                borderRightColor: corAtiva,
                transform: [{ rotate: `${anguloDireito}deg` }],
              },
            ]}
          />
        </View>
      )}

      {/* Metade esquerda (50% a 100%) */}
      {percentual > 50 && (
        <View
          style={[styles.halfMask, { left: 0, width: metade, height: tamanho }]}
        >
          <View
            style={[
              styles.semiCircle,
              {
                left: 0,
                width: tamanho,
                height: tamanho,
                borderRadius: raio,
                borderWidth: espessura,
                borderBottomColor: corAtiva,
                borderLeftColor: corAtiva,
                transform: [{ rotate: `${anguloEsquerdo}deg` }],
              },
            ]}
          />
        </View>
      )}

      {/* Texto central */}
      <View style={styles.centerContent}>
        <Text style={styles.ringText}>
          <Text style={styles.ringBold}>{concluidos}</Text>/{meta}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    borderColor: '#E5E7EB',
  },
  halfMask: {
    position: 'absolute',
    top: 0,
    overflow: 'hidden',
  },
  semiCircle: {
    position: 'absolute',
    top: 0,
    borderColor: 'transparent',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  ringBold: {
    color: '#111827',
    fontWeight: '700',
  },
});
