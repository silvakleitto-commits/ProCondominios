/**
 * ProCondominios - Configuração do Supabase, WhatsApp e Planos de Assinatura
 */
window.CONDOGEST_CONFIG = {
  SUPABASE_URL: 'https://yxmdjzuwwjcooiyhvsmu.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_3cUjeb20Y3oRofKNFrRTvw_O8CAdYaq',
  WHATSAPP_NUMBER: '5555992076676',
  PLANS: [
    {
      id: 'essencial',
      name: 'Essencial',
      subtitle: 'Para síndicos em início de carteira',
      monthlyPrice: 447,
      annualPrice: 357,
      popular: false,
      features: [
        'Até 2 condomínios ativos',
        'Até 150 unidades cadastradas',
        'Portal do Condômino (CPF + senha)',
        'Abertura de chamados com fotos',
        'Vistorias com checklist e fotos',
        'Mural de comunicados e documentos'
      ]
    },
    {
      id: 'profissional',
      name: 'Profissional',
      subtitle: 'Ideal para o Síndico Profissional',
      monthlyPrice: 1497,
      annualPrice: 1197,
      popular: true,
      features: [
        'Até 8 condomínios ativos',
        'Até 600 unidades cadastradas',
        'Tudo do plano Essencial',
        'Importação em lote (Excel / CSV)',
        'Relatórios de vistoria em PDF',
        'Controle de pendências integrado',
        'Reservas de áreas comuns'
      ]
    },
    {
      id: 'administradora',
      name: 'Administradora',
      subtitle: 'Para grandes carteiras e empresas',
      monthlyPrice: 2497,
      annualPrice: 1997,
      popular: false,
      features: [
        'Condomínios ilimitados',
        'Unidades e moradores ilimitados',
        'Tudo do plano Profissional',
        'Implantação assistida via WhatsApp',
        'Suporte prioritário dedicado',
        'Backup e isolamento em nuvem'
      ]
    }
  ]
};
