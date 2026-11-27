/**
 * Tema CONEXY — tirado do Manual de Identidade Visual.
 * App: fundo Azul Noite, cards em Azul Profundo, textos em Prata,
 * Laranja Amazonas só para a ação principal. "O laranja é a faísca:
 * aparece pouco, mas sempre."
 */
export const brand = {
  azulNoite: '#0B1E3D',
  azulProfundo: '#143A73',
  azulTapajos: '#5B8DD0',
  laranjaAmazonas: '#E8833A',
  cobre: '#D9925A',
  areia: '#B88A5A',
  prata: '#E6ECF5',
  offWhite: '#F5F8FD',
} as const;

export const colors = {
  background: brand.azulNoite,
  surface: brand.azulProfundo,
  surfaceMuted: '#10305F',
  border: '#24508F',
  text: brand.prata,
  textMuted: '#A9B8D0',
  placeholder: '#6F84A8',
  textOnAccent: brand.azulNoite,
  accent: brand.laranjaAmazonas,
  link: brand.azulTapajos,
  detail: brand.cobre,
  success: '#4CC38A',
  warning: '#F2C14E',
  danger: '#F06A6A',
} as const;

export const fonts = {
  regular: 'Montserrat_400Regular',
  medium: 'Montserrat_500Medium',
  semibold: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
} as const;

export const type = {
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 30, color: colors.text },
  subtitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  // Descritor de marca: caixa alta, espaçamento largo, cobre.
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 3,
    textTransform: 'uppercase' as const,
    color: colors.detail,
  },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;
