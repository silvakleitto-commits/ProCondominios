import { renderAll } from '../app/render.js';
import { AppState } from '../app/state.js';
import { formatBRL } from '../utils/format.js';
import { Icons } from '../utils/icons.js';
import { showToast } from '../utils/toast.js';

/**
 * ProCondominios - Landing Page de Alta Conversão para Síndicos Profissionais
 * Módulo isolado da aplicação logada.
 */

export const LandingState = {
  tourTab: 'syndic', // 'syndic' | 'resident' | 'inspection'
  billingCycle: 'monthly', // 'monthly' | 'annual'
  calcCondos: 4,
  calcUnits: 220
};
export function getWhatsAppNumber() {
  return (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.WHATSAPP_NUMBER) || '5555992076676';
}
export function getWhatsAppLink(message) {
  const num = getWhatsAppNumber();
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}
export function openPortalFromLanding(role = 'resident', authMode = 'login') {
  AppState.publicView = 'login';
  AppState.db.session.loginChoiceRole = role;
  AppState.db.session.authMode = role === 'admin' ? authMode : 'login';
  window.CondoData.saveDB(AppState.db);
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderAll();
}
export function backToLandingPage() {
  AppState.publicView = 'landing';
  AppState.activeModal = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderAll();
}
export function scrollToLandingSection(id) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
export function setLandingTourTab(tab) {
  LandingState.tourTab = tab;
  renderAll();
}
export function toggleLandingBilling(cycle) {
  LandingState.billingCycle = cycle;
  renderAll();
}
export function selectPlanForWhatsApp(planName, price) {
  const cycleLabel = LandingState.billingCycle === 'annual' ? 'Anual' : 'Mensal';
  const msg = `Olá! Tenho interesse em assinar o *Plano ${planName}* (${cycleLabel} - R$ ${price}/mês) da plataforma *ProCondominios*. Gostaria de ativar minha conta!`;
  window.open(getWhatsAppLink(msg), '_blank', 'noopener');
}
export function calculateRecommendedPlan(condos, units, cycle = LandingState.billingCycle) {
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  let planId = 'administradora';
  let reason = 'Carteira acima de 8 condomínios ou 600 unidades — acesso ilimitado.';
  if (condos <= 2 && units <= 150) {
    planId = 'essencial';
    reason = 'Atende até 2 condomínios e 150 unidades.';
  } else if (condos <= 8 && units <= 600) {
    planId = 'profissional';
    reason = 'Atende até 8 condomínios e 600 unidades.';
  }

  const plan = plans.find(p => p.id === planId) || plans[0] || {
    id: planId,
    name: planId === 'essencial' ? 'Essencial' : planId === 'profissional' ? 'Profissional' : 'Administradora',
    monthlyPrice: planId === 'essencial' ? 97 : planId === 'profissional' ? 197 : 347,
    annualPrice: planId === 'essencial' ? 79 : planId === 'profissional' ? 159 : 279
  };

  let volumeDiscount = 0;
  if (condos >= 10 || units >= 800) {
    volumeDiscount = 15;
  } else if (condos >= 5 || units >= 300) {
    volumeDiscount = 10;
  } else if (condos >= 3 || units >= 180) {
    volumeDiscount = 5;
  }

  const isAnnual = cycle === 'annual';
  const basePrice = isAnnual ? plan.annualPrice : plan.monthlyPrice;
  const finalPrice = Math.round(basePrice * (1 - volumeDiscount / 100));
  const perUnit = units > 0 ? (finalPrice / units) : finalPrice;

  return {
    plan,
    reason,
    volumeDiscount,
    isAnnual,
    basePrice,
    finalPrice,
    perUnit
  };
}
export function setLandingCalcBilling(cycle) {
  LandingState.billingCycle = cycle;
  renderAll();
}
export function updateLandingCalculator(source = 'number') {
  const condosInput = document.getElementById('lpCalcCondos');
  const condosRange = document.getElementById('lpCalcCondosRange');
  const unitsInput = document.getElementById('lpCalcUnits');
  const unitsRange = document.getElementById('lpCalcUnitsRange');

  const rawCondos = source === 'range' ? condosRange?.value : condosInput?.value;
  const rawUnits = source === 'range' ? unitsRange?.value : unitsInput?.value;

  const condos = Math.max(1, Math.min(200, parseInt(rawCondos, 10) || 1));
  const units = Math.max(10, Math.min(10000, parseInt(rawUnits, 10) || 10));

  LandingState.calcCondos = condos;
  LandingState.calcUnits = units;

  if (condosInput && source === 'range') condosInput.value = condos;
  if (condosRange && source !== 'range') condosRange.value = Math.min(30, condos);
  if (unitsInput && source === 'range') unitsInput.value = units;
  if (unitsRange && source !== 'range') unitsRange.value = Math.min(1500, units);

  const calc = calculateRecommendedPlan(condos, units, LandingState.billingCycle);

  const planNameEl = document.getElementById('lpCalcPlanNameOut');
  const reasonEl = document.getElementById('lpCalcReasonOut');
  const discountEl = document.getElementById('lpCalcDiscountOut');
  const baseEl = document.getElementById('lpCalcBaseOut');
  const priceEl = document.getElementById('lpCalcPriceOut');
  const perUnitEl = document.getElementById('lpCalcPerUnitOut');

  if (planNameEl) planNameEl.textContent = `Plano ${calc.plan.name}`;
  if (reasonEl) reasonEl.textContent = calc.reason;
  if (discountEl) {
    if (calc.volumeDiscount > 0) {
      discountEl.textContent = `-${calc.volumeDiscount}% por volume${calc.isAnnual ? ' + 20% anual' : ''}`;
      discountEl.style.display = 'inline-block';
    } else if (calc.isAnnual) {
      discountEl.textContent = '20% desconto anual aplicado';
      discountEl.style.display = 'inline-block';
    } else {
      discountEl.style.display = 'none';
    }
  }
  if (baseEl) {
    baseEl.textContent = `De R$ ${calc.basePrice}/mês`;
    baseEl.style.display = calc.volumeDiscount > 0 ? 'inline' : 'none';
  }
  if (priceEl) priceEl.textContent = `R$ ${calc.finalPrice}/mês`;
  if (perUnitEl) perUnitEl.textContent = `${formatBRL(calc.perUnit)} / unidade`;
}
export function hireCalculatedPlanOnWhatsApp() {
  const calc = calculateRecommendedPlan(LandingState.calcCondos, LandingState.calcUnits, LandingState.billingCycle);
  const cycleLabel = calc.isAnnual ? 'Anual (-20%)' : 'Mensal';
  const discountTxt = calc.volumeDiscount > 0 ? ` com *${calc.volumeDiscount}% de desconto por volume*` : '';
  const msg = `Olá! Fiz a simulação no site da *ProCondominios*:\n• Condomínios: *${LandingState.calcCondos}*\n• Unidades: *${LandingState.calcUnits}*\n• Plano indicado: *Plano ${calc.plan.name}* (${cycleLabel})${discountTxt}\n• Valor simulado: *R$ ${calc.finalPrice}/mês*\n\nQuero ativar essa condição!`;
  window.open(getWhatsAppLink(msg), '_blank', 'noopener');
}
export function submitLandingChecklistLead(e) {
  e.preventDefault();
  const name = document.getElementById('lpLeadName')?.value.trim() || 'Síndico';
  const email = document.getElementById('lpLeadEmail')?.value.trim() || '';
  if (!email) {
    showToast('Informe seu e-mail para liberar o checklist.');
    return;
  }

  const items = [
    '1. Validade do AVCB (Auto de Vistoria do Corpo de Bombeiros)',
    '2. Laudo de manutenção preventiva de elevadores (RIA)',
    '3. Limpeza semestral de caixas d’água e laudo de potabilidade',
    '4. Recarga e teste hidrostático de extintores e mangueiras',
    '5. Medição anual do SPDA (para-raios) e aterramento elétrico',
    '6. Revisão de bombas de recalque, drenagem e gerador',
    '7. Funcionamento de portões eletrônicos, interfones e CFTV',
    '8. Teste das luzes de emergência e sinalização de rotas de fuga',
    '9. Inspeção de telhado, calhas, ralos e pontos de infiltração',
    '10. Organização da casa de máquinas, barrilete e quadros elétricos',
    '11. Segurança e conservação de playground, salão e áreas de lazer',
    '12. Vigência do seguro obrigatório da edificação e atas em dia',
    '13. Registro fotográfico de áreas comuns e não-conformidades',
    '14. Triagem de chamados de moradores com fotos e prazos',
    '15. Fechamento de pendências preventivas com laudo técnico em PDF'
  ];

  AppState.activeModal = {
    title: 'Checklist Técnico de 15 Itens — Vistorias Condominiais',
    html: `
      <p style="font-size:13px;color:#047857;font-weight:700;margin-bottom:10px;">
        ✓ Material liberado para ${name} (${email})
      </p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;max-height:300px;overflow-y:auto;font-size:12.5px;color:#1e293b;line-height:1.7;margin-bottom:14px;">
        ${items.map(it => `<div>${it}</div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <button class="btn-outline-sm" onclick="closeModal()">Fechar</button>
        <button class="btn-solid-sm" onclick="window.print()">🖨️ Salvar / Imprimir PDF</button>
      </div>
    `
  };
  showToast('Checklist liberado!');
  renderAll();
}
export function submitLandingQuoteForm(e) {
  e.preventDefault();
  const name = document.getElementById('lpQuoteName')?.value.trim() || '';
  const whatsapp = document.getElementById('lpQuotePhone')?.value.trim() || '';
  const city = document.getElementById('lpQuoteCity')?.value.trim() || '';
  const condos = document.getElementById('lpQuoteCondos')?.value.trim() || '';
  const units = document.getElementById('lpQuoteUnits')?.value.trim() || '';
  const challenge = document.getElementById('lpQuoteChallenge')?.value || '';

  if (!name || !whatsapp) {
    showToast('Preencha seu nome e WhatsApp.');
    return;
  }

  const msg = [
    `Olá! Sou *${name}* (${whatsapp}) e quero contratar a plataforma *ProCondominios*.`,
    city ? `• Cidade/Bairro: ${city}` : '',
    condos ? `• Condomínios na carteira: ${condos}` : '',
    units ? `• Total aproximado de unidades: ${units}` : '',
    challenge ? `• Principal desafio hoje: ${challenge}` : ''
  ].filter(Boolean).join('\n');

  showToast('Abrindo WhatsApp com sua solicitação...');
  window.open(getWhatsAppLink(msg), '_blank', 'noopener');
}
export function renderLandingTourMockup() {
  const tab = LandingState.tourTab;
  if (tab === 'resident') {
    return `
      <div class="lp-tour-panel">
        <div class="lp-tour-info">
          <span class="lp-badge-green">🏠 Portal do Condômino</span>
          <h3>Autonomia para o morador, zero ruído para você</h3>
          <p>Cada condômino acessa exclusivamente os dados da sua unidade pelo celular ou computador usando apenas CPF e senha cadastrados por você.</p>
          <ul class="lp-check-list lp-check-list-pro">
            <li><span class="lp-chk-icon green">✓</span><span>Mural de avisos e comunicados oficiais em tempo real</span></li>
            <li><span class="lp-chk-icon green">✓</span><span>Abertura de chamados com foto e acompanhamento de status</span></li>
            <li><span class="lp-chk-icon green">✓</span><span>Reserva de áreas comuns por turnos (Manhã, Tarde, Noite ou Dia inteiro)</span></li>
            <li><span class="lp-chk-icon green">✓</span><span>Acesso a atas, regulamento interno e contatos de emergência</span></li>
          </ul>
          <div class="lp-tour-cta-row">
            <button class="lp-btn-emerald" onclick="openPortalFromLanding('resident', 'login')">Simular Portal do Morador →</button>
          </div>
        </div>
        <div class="lp-tour-screen lp-tour-screen-pro">
          <div class="lp-mock-bar">
            <div class="lp-mock-dots"><span></span><span></span><span></span></div>
            <small>Portal do Condômino · procondominios.com.br</small>
          </div>
          <div class="lp-mock-body">
            <div class="lp-mock-user-strip">
              <div>
                <strong>Olá, Mariana Silva</strong>
                <small>Residencial Solar · Apto 402</small>
              </div>
              <span class="lp-pill-green">● Online</span>
            </div>
            <div class="lp-mock-alert">📢 <strong>Comunicado:</strong> Manutenção dos elevadores neste sábado (09h–12h)</div>
            <div class="lp-mock-grid-4">
              <div class="lp-mock-tile"><span>🔧</span>Chamados</div>
              <div class="lp-mock-tile"><span>📅</span>Reservas</div>
              <div class="lp-mock-tile"><span>📁</span>Documentos</div>
              <div class="lp-mock-tile"><span>🚨</span>Emergência</div>
            </div>
            <div class="lp-mock-card lp-mock-card-flex">
              <div>
                <strong>#CH-1042 · Iluminação do hall</strong>
                <span>Status: Em andamento · Foto anexada 📷</span>
              </div>
              <span class="lp-tag-amber">Em análise</span>
            </div>
            <div class="lp-mock-card lp-mock-card-flex">
              <div>
                <strong>🎉 Reserva · Salão de Festas</strong>
                <span>25/12/2026 · 🌅 Turno Manhã (08h às 12h)</span>
              </div>
              <span class="lp-tag-green">Confirmada</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (tab === 'inspection') {
    return `
      <div class="lp-tour-panel">
        <div class="lp-tour-info">
          <span class="lp-badge-blue">📋 Vistorias & Laudos PDF</span>
          <h3>Checklists em campo com fotos e relatório A4 em 1 clique</h3>
          <p>Execute vistorias pelo celular ou notebook, anexe fotos das áreas comuns e gere automaticamente pendências e laudos técnicos em PDF.</p>
          <ul class="lp-check-list lp-check-list-pro">
            <li><span class="lp-chk-icon blue">✓</span><span>Índice de conformidade (%) calculado automaticamente</span></li>
            <li><span class="lp-chk-icon blue">✓</span><span>Itens reprovados viram pendências na hora com prioridade</span></li>
            <li><span class="lp-chk-icon blue">✓</span><span>Fotos organizadas por ambiente com legenda técnica</span></li>
            <li><span class="lp-chk-icon blue">✓</span><span>Exportação direta em PDF A4 pronto para assembleias</span></li>
          </ul>
          <div class="lp-tour-cta-row">
            <button class="lp-btn-emerald" onclick="scrollToLandingSection('lp-planos')">Ver Planos com Vistorias →</button>
          </div>
        </div>
        <div class="lp-tour-screen lp-tour-screen-pro">
          <div class="lp-mock-bar">
            <div class="lp-mock-dots"><span></span><span></span><span></span></div>
            <small>Laudo Técnico de Vistoria · ProCondomínios</small>
          </div>
          <div class="lp-mock-body">
            <div class="lp-mock-kpis">
              <div><small>Verificados</small><strong>4 / 5</strong></div>
              <div><small>Conformidade</small><strong style="color:#047857;">80%</strong></div>
              <div><small>Pendências</small><strong style="color:#f59e0b;">1 gerada</strong></div>
            </div>
            <div class="lp-mock-progress-wrap">
              <div class="lp-mock-progress-head"><span>Índice de Conformidade</span><strong>80%</strong></div>
              <div class="lp-mock-progress-bar"><div style="width:80%;"></div></div>
            </div>
            <div class="lp-mock-card lp-mock-card-flex">
              <div>
                <strong>✓ Hall de entrada · ✓ Elevadores · ✓ Piscina</strong>
                <span>3 ambientes aprovados sem ressalvas</span>
              </div>
              <span class="lp-tag-green">Conforme</span>
            </div>
            <div class="lp-mock-card lp-mock-card-flex" style="border-color:#fecaca;background:#fef2f2;">
              <div>
                <strong style="color:#991b1b;">⚠️ Garagem G1: Lâmpada queimada</strong>
                <span style="color:#b91c1c;">Foto anexada · Pendência #PND-88 criada</span>
              </div>
              <span class="lp-tag-blue">📄 PDF A4</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="lp-tour-panel">
      <div class="lp-tour-info">
        <span class="lp-badge-blue">🏢 Painel do Síndico Profissional</span>
        <h3>Todos os seus condomínios em um único painel executivo</h3>
        <p>Gerencie múltiplos condomínios, importe centenas de moradores via Excel/CSV com um clique e acompanhe chamados, vistorias e pendências em tempo real.</p>
        <ul class="lp-check-list lp-check-list-pro">
          <li><span class="lp-chk-icon blue">✓</span><span>Multi-condomínios isolados e organizados na nuvem</span></li>
          <li><span class="lp-chk-icon blue">✓</span><span>Importação em lote de moradores (Excel, CSV ou texto)</span></li>
          <li><span class="lp-chk-icon blue">✓</span><span>Central de chamados com direcionamento direto ao WhatsApp</span></li>
          <li><span class="lp-chk-icon blue">✓</span><span>Agenda de vistorias, equipe de campo e controle de pendências</span></li>
        </ul>
        <div class="lp-tour-cta-row">
          <button class="lp-btn-emerald" onclick="openPortalFromLanding('admin', 'login')">Acessar Painel do Gestor →</button>
        </div>
      </div>
      <div class="lp-tour-screen lp-tour-screen-pro">
        <div class="lp-mock-bar">
          <div class="lp-mock-dots"><span></span><span></span><span></span></div>
          <small>Painel Executivo · ProCondomínios</small>
        </div>
        <div class="lp-mock-shell">
          <aside class="lp-mock-sidebar">
            <div class="lp-mock-side-item active">📊 Dashboard</div>
            <div class="lp-mock-side-item">🏢 Condomínios</div>
            <div class="lp-mock-side-item">👥 Moradores</div>
            <div class="lp-mock-side-item">📋 Vistorias</div>
            <div class="lp-mock-side-item">🔧 Chamados</div>
            <div class="lp-mock-side-item">📄 Relatórios PDF</div>
          </aside>
          <div class="lp-mock-body" style="flex:1;">
            <div class="lp-mock-kpis">
              <div><small>Condomínios</small><strong>8</strong></div>
              <div><small>Condôminos</small><strong>480</strong></div>
              <div><small>Chamados</small><strong style="color:#2563eb;">3 ativos</strong></div>
            </div>
            <div class="lp-mock-card lp-mock-card-flex" style="border-color:#fecaca;background:#fef2f2;">
              <div>
                <strong style="color:#991b1b;">🚨 #CH-1045 · Vazamento Garagem G1</strong>
                <span style="color:#b91c1c;">Ed. Horizonte · Foto anexada</span>
              </div>
              <span class="lp-tag-green">📲 WhatsApp</span>
            </div>
            <div class="lp-mock-card lp-mock-card-flex">
              <div>
                <strong>📥 Importação em lote concluída</strong>
                <span>120 moradores cadastrados · Senha inicial gerada</span>
              </div>
              <span class="lp-tag-blue">Concluído</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
export function renderLandingPage() {
  const plans = (window.CONDOGEST_CONFIG && window.CONDOGEST_CONFIG.PLANS) || [];
  const isAnnual = LandingState.billingCycle === 'annual';
  const defaultWaMsg = 'Olá! Gostaria de conhecer os planos da plataforma ProCondominios para síndicos profissionais.';

  const calc = calculateRecommendedPlan(LandingState.calcCondos, LandingState.calcUnits, LandingState.billingCycle);

  return `
    <div class="lp-page">
      <!-- Navbar Fixa -->
      <header class="lp-navbar">
        <div class="lp-container lp-nav-inner">
          <div class="lp-brand" onclick="window.scrollTo({top:0,behavior:'smooth'})">
            <div class="lp-brand-icon">${Icons.buildingLogo}</div>
            <div>
              <strong>ProCondominios</strong>
              <span>Plataforma para Síndicos</span>
            </div>
          </div>

          <nav class="lp-nav-links">
            <a href="#lp-pilares" onclick="event.preventDefault(); scrollToLandingSection('lp-pilares')">Recursos</a>
            <a href="#lp-tour" onclick="event.preventDefault(); scrollToLandingSection('lp-tour')">Plataforma</a>
            <a href="#lp-planos" onclick="event.preventDefault(); scrollToLandingSection('lp-planos')">Planos</a>
            <a href="#lp-calculadora" onclick="event.preventDefault(); scrollToLandingSection('lp-calculadora')">Calculadora</a>
            <a href="#lp-contato" onclick="event.preventDefault(); scrollToLandingSection('lp-contato')">Contato</a>
          </nav>

          <div class="lp-nav-actions">
            <button class="lp-btn-ghost" onclick="openPortalFromLanding('resident', 'login')">Acessar Portal</button>
            <button class="lp-btn-emerald" onclick="scrollToLandingSection('lp-planos')">Ver Planos</button>
          </div>
        </div>
      </header>

      <main>
      <!-- Hero Section -->
      <section class="lp-hero">
        <div class="lp-container lp-hero-grid">
          <div class="lp-hero-copy">
            <div class="lp-hero-pill">🚀 Sistema Web + PWA para Síndicos Profissionais e Administradoras</div>
            <h1>Gestão Condominial Transparente, Técnica e Sem Improvisos.</h1>
            <p class="lp-hero-sub">
              A plataforma <strong>ProCondominios</strong> centraliza seus condomínios, vistorias com fotos e PDF, chamados com envio direto ao WhatsApp, documentos e reservas — valorizando sua gestão e trazendo transparência aos moradores.
            </p>

            <div class="lp-hero-ctas">
              <button class="lp-btn-emerald-lg" onclick="scrollToLandingSection('lp-planos')">
                Conhecer Planos de Assinatura →
              </button>
              <button class="lp-btn-outline-light" onclick="openPortalFromLanding('admin', 'login')">
                Já sou Síndico · Entrar
              </button>
              <button class="lp-btn-outline-light" onclick="openPortalFromLanding('resident', 'login')">
                🏠 Portal do Condômino
              </button>
            </div>

            <div class="lp-hero-trust">
              <span>✓ Acesso na nuvem 24/7</span>
              <span>✓ Funciona no PC e celular</span>
              <span>✓ Dados isolados por condomínio</span>
            </div>
          </div>

          <!-- Mockup Notebook + Smartphone -->
          <div class="lp-hero-visual">
            <div class="lp-laptop-mock">
              <div class="lp-laptop-top">
                <span></span><span></span><span></span>
                <small>procondominios.com.br — Painel do Síndico</small>
              </div>
              <div class="lp-laptop-screen">
                <div class="lp-mock-kpis">
                  <div><small>Condomínios</small><strong>6 Ativos</strong></div>
                  <div><small>Conformidade</small><strong style="color:#047857;">94%</strong></div>
                  <div><small>Chamados</small><strong style="color:#3b82f6;">&lt; 24h</strong></div>
                </div>
                <div class="lp-mock-card" style="margin-top:10px;">
                  <strong>📋 Vistoria Mensal · Ed. Horizonte</strong>
                  <span>4 fotos anexadas · Relatório PDF pronto para assembleia</span>
                </div>
                <div class="lp-mock-card" style="margin-top:8px;">
                  <strong>🔧 #CH-1028 · Reparo Portão Garagem</strong>
                  <span>Morador Apto 302 · Concluído em 4h</span>
                </div>
              </div>
            </div>

            <div class="lp-phone-mock">
              <div class="lp-phone-notch"></div>
              <div class="lp-phone-body">
                <small style="color:#047857;font-weight:700;">PORTAL DO MORADOR</small>
                <strong>Olá, Condômino</strong>
                <div class="lp-phone-btn">📁 Documentos Oficiais</div>
                <div class="lp-phone-btn">🔧 Abrir Chamado com Foto</div>
                <div class="lp-phone-btn">📅 Reservar Salão</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Faixa de Números de Impacto -->
      <section class="lp-metrics-strip">
        <div class="lp-container lp-metrics-grid">
          <div class="lp-metric-item">
            <strong>1 Clique</strong>
            <span>Laudos técnicos de vistoria e relatórios gerenciais em PDF</span>
          </div>
          <div class="lp-metric-item">
            <strong>100%</strong>
            <span>Transparência documental com atas e regulamentos por condomínio</span>
          </div>
          <div class="lp-metric-item">
            <strong>&lt; 24h</strong>
            <span>Agilidade operacional para triagem e resposta de chamados</span>
          </div>
        </div>
      </section>

      <!-- Seção 2: Os 4 Pilares da Plataforma -->
      <section id="lp-pilares" class="lp-section">
        <div class="lp-container">
          <div class="lp-section-head">
            <span class="lp-tag">Por que escolher o ProCondominios</span>
            <h2>Tudo o que um Síndico Profissional precisa para escalar sua carteira</h2>
            <p>Substitua planilhas soltas e grupos de WhatsApp por um processo profissional que impressiona conselheiros e moradores.</p>
          </div>

          <div class="lp-pillars-grid">
            <div class="lp-pillar-card">
              <div class="lp-pillar-icon blue">📁</div>
              <h3>Documentos e Comunicados</h3>
              <p>Fim das pastas físicas confusas. Atas, regulamentos internos e comunicados segmentados por condomínio, acessíveis 24/7 no celular do morador.</p>
            </div>
            <div class="lp-pillar-card">
              <div class="lp-pillar-icon green">📋</div>
              <h3>Vistorias Técnicas com PDF</h3>
              <p>Checklists em campo com upload de fotos, cálculo automático de conformidade, geração de pendências e relatório pronto em PDF.</p>
            </div>
            <div class="lp-pillar-card">
              <div class="lp-pillar-icon amber">🔧</div>
              <h3>Chamados e Emergências</h3>
              <p>Moradores abrem chamados com foto direto do celular. Cada solicitação vira pendência rastreável com envio direto para o WhatsApp.</p>
            </div>
            <div class="lp-pillar-card">
              <div class="lp-pillar-icon purple">👥</div>
              <h3>Importação em Lote (Excel/CSV)</h3>
              <p>Cadastre centenas de moradores em segundos subindo sua planilha com Nome e CPF — a senha inicial já é gerada automaticamente.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Seção 3: Tour Interativo pela Plataforma -->
      <section id="lp-tour" class="lp-section lp-bg-soft">
        <div class="lp-container">
          <div class="lp-section-head">
            <span class="lp-tag">Tour Interativo</span>
            <h2>Veja como o ProCondominios funciona na prática</h2>
            <p>Alterne entre as visões abaixo para explorar os módulos do sistema.</p>
          </div>

          <div class="lp-tour-tabs">
            <button class="lp-tour-tab ${LandingState.tourTab === 'syndic' ? 'active' : ''}" onclick="setLandingTourTab('syndic')">
              🏢 Visão do Síndico
            </button>
            <button class="lp-tour-tab ${LandingState.tourTab === 'resident' ? 'active' : ''}" onclick="setLandingTourTab('resident')">
              🏠 Visão do Morador
            </button>
            <button class="lp-tour-tab ${LandingState.tourTab === 'inspection' ? 'active' : ''}" onclick="setLandingTourTab('inspection')">
              📋 Vistorias &amp; Conselho Fiscal
            </button>
          </div>

          ${renderLandingTourMockup()}
        </div>
      </section>

      <!-- Seção 4: Metodologia (Primeiros 90 Dias / Implantação) -->
      <section class="lp-section">
        <div class="lp-container">
          <div class="lp-section-head">
            <span class="lp-tag">Implantação Sem Atrito</span>
            <h2>Da contratação à gestão profissional em 3 passos</h2>
            <p>Um roteiro claro para você implantar o ProCondominios nos seus condomínios e apresentar resultados já nas primeiras assembleias.</p>
          </div>

          <div class="lp-steps-grid">
            <div class="lp-step-card">
              <div class="lp-step-num">Passo 1</div>
              <h3>Diagnóstico e Cadastro</h3>
              <p>Crie sua conta de Síndico, cadastre seus condomínios, suba atas/regulamentos e faça a primeira vistoria técnica com fotos e laudo em PDF.</p>
            </div>
            <div class="lp-step-card">
              <div class="lp-step-num">Passo 2</div>
              <h3>Implantação dos Moradores</h3>
              <p>Importe sua planilha de condôminos em lote (Excel/CSV), libere o acesso por CPF e centralize todos os chamados e reservas na plataforma.</p>
            </div>
            <div class="lp-step-card">
              <div class="lp-step-num">Passo 3</div>
              <h3>Governança e Escala</h3>
              <p>Acompanhe indicadores operacionais, resolva pendências preventivas e apresente relatórios transparentes que valorizam o seu trabalho.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Seção 5: PLANOS DE ASSINATURA PARA O SÍNDICO -->
      <section id="lp-planos" class="lp-section lp-bg-dark">
        <div class="lp-container">
          <div class="lp-section-head light">
            <span class="lp-tag light">Planos de Assinatura</span>
            <h2>Escolha o plano ideal para a sua carteira de condomínios</h2>
            <p>Planos flexíveis para síndicos profissionais e administradoras. Sem taxa de adesão e com ativação rápida.</p>

            <div class="lp-billing-toggle">
              <button class="${!isAnnual ? 'active' : ''}" onclick="toggleLandingBilling('monthly')">Mensal</button>
              <button class="${isAnnual ? 'active' : ''}" onclick="toggleLandingBilling('annual')">Anual <span class="lp-save-pill">-20%</span></button>
            </div>
          </div>

          <div class="lp-plans-grid">
            ${plans.map(plan => {
              const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
              return `
                <div class="lp-plan-card ${plan.popular ? 'popular' : ''}">
                  ${plan.popular ? `<div class="lp-popular-ribbon">MAIS ESCOLHIDO</div>` : ''}
                  <h3>${plan.name}</h3>
                  <p class="lp-plan-sub">${plan.subtitle}</p>
                  <div class="lp-plan-price">
                    <span class="currency">R$</span>
                    <span class="value">${price}</span>
                    <span class="period">/mês</span>
                  </div>
                  <div class="lp-plan-cycle">${isAnnual ? 'Cobrança anual com desconto' : 'Cobrança mensal sem fidelidade'}</div>

                  <ul class="lp-plan-features">
                    ${plan.features.map(f => `<li><span>✓</span> ${f}</li>`).join('')}
                  </ul>

                  <button class="${plan.popular ? 'lp-btn-emerald-lg' : 'lp-btn-plan-outline'}" style="width:100%;margin-top:auto;" onclick="selectPlanForWhatsApp('${plan.name}', ${price})">
                    Assinar Plano ${plan.name}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- Seção 6: Calculadora Interativa de Plano + Checklist Técnico -->
      <section id="lp-calculadora" class="lp-section lp-bg-soft">
        <div class="lp-container lp-tools-grid">
          <!-- Calculadora de Plano Ideal -->
          <div class="lp-tool-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
              <span class="lp-tag">Calculadora de Plano Ideal</span>
              <div class="lp-calc-cycle-toggle">
                <button type="button" class="${!isAnnual ? 'active' : ''}" onclick="setLandingCalcBilling('monthly')">Mensal</button>
                <button type="button" class="${isAnnual ? 'active' : ''}" onclick="setLandingCalcBilling('annual')">Anual -20%</button>
              </div>
            </div>
            <h3>Descubra o plano certo e seu desconto por volume</h3>
            <p style="font-size:13.5px;color:#475569;margin-bottom:14px;">
              Informe quantos condomínios e unidades você administra para calcular o plano ideal e o desconto progressivo automático.
            </p>

            <div class="lp-calc-sliders">
              <div class="lp-calc-field">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <label for="lpCalcCondos" class="form-label" style="margin:0;">Condomínios ativos</label>
                  <input type="number" id="lpCalcCondos" class="form-control lp-calc-num" min="1" max="200" value="${LandingState.calcCondos}" oninput="updateLandingCalculator('number')" />
                </div>
                <input type="range" id="lpCalcCondosRange" aria-label="Condomínios ativos (controle deslizante)" class="lp-range" min="1" max="30" value="${Math.min(30, LandingState.calcCondos)}" oninput="updateLandingCalculator('range')" />
              </div>

              <div class="lp-calc-field">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <label for="lpCalcUnits" class="form-label" style="margin:0;">Total de unidades</label>
                  <input type="number" id="lpCalcUnits" class="form-control lp-calc-num" min="10" max="10000" value="${LandingState.calcUnits}" oninput="updateLandingCalculator('number')" />
                </div>
                <input type="range" id="lpCalcUnitsRange" aria-label="Total de unidades (controle deslizante)" class="lp-range" min="10" max="1500" step="10" value="${Math.min(1500, LandingState.calcUnits)}" oninput="updateLandingCalculator('range')" />
              </div>
            </div>

            <div class="lp-calc-recommendation">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <small style="font-size:11.5px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.4px;">Plano recomendado</small>
                  <div id="lpCalcPlanNameOut" style="font-size:20px;font-weight:800;color:#0f172a;margin-top:2px;">Plano ${calc.plan.name}</div>
                  <div id="lpCalcReasonOut" style="font-size:12.5px;color:#475569;margin-top:2px;">${calc.reason}</div>
                </div>
                <span id="lpCalcDiscountOut" class="lp-calc-discount-pill" style="display:${(calc.volumeDiscount > 0 || calc.isAnnual) ? 'inline-block' : 'none'};">
                  ${calc.volumeDiscount > 0 ? `-${calc.volumeDiscount}% por volume${calc.isAnnual ? ' + 20% anual' : ''}` : (calc.isAnnual ? '20% desconto anual aplicado' : '')}
                </span>
              </div>

              <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid #dbeafe;">
                <div>
                  <span id="lpCalcBaseOut" style="font-size:12.5px;color:#475569;text-decoration:line-through;margin-right:8px;display:${calc.volumeDiscount > 0 ? 'inline' : 'none'};">De R$ ${calc.basePrice}/mês</span>
                  <strong id="lpCalcPriceOut" style="font-size:24px;font-weight:800;color:#047857;">R$ ${calc.finalPrice}/mês</strong>
                </div>
                <div id="lpCalcPerUnitOut" style="font-size:12.5px;font-weight:700;color:#1d4ed8;">${formatBRL(calc.perUnit)} / unidade</div>
              </div>
            </div>

            <button type="button" class="lp-btn-emerald-lg" style="width:100%;margin-top:14px;" onclick="hireCalculatedPlanOnWhatsApp()">
              💬 Contratar com esta Condição
            </button>
          </div>

          <!-- Isca Digital -->
          <div class="lp-tool-card">
            <span class="lp-tag" style="background:#d1fae5;color:#047857;">Material Gratuito</span>
            <h3>Checklist Técnico de 15 Itens para Vistorias</h3>
            <p style="font-size:13.5px;color:#475569;margin-bottom:16px;">
              Baixe gratuitamente o roteiro completo que síndicos profissionais e vistoriadores usam em campo para não deixar nenhuma pendência passar.
            </p>

            <form onsubmit="submitLandingChecklistLead(event)" style="display:flex;flex-direction:column;gap:10px;">
              <input type="text" id="lpLeadName" aria-label="Seu nome" class="form-control" placeholder="Seu nome" required />
              <input type="email" id="lpLeadEmail" aria-label="Seu melhor e-mail" class="form-control" placeholder="Seu melhor e-mail" required />
              <button type="submit" class="lp-btn-emerald-lg" style="width:100%;">
                📥 Liberar Checklist em PDF
              </button>
            </form>
          </div>
        </div>
      </section>

      <!-- Seção 7: Formulário Inteligente de Proposta / Demonstração -->
      <section id="lp-contato" class="lp-section">
        <div class="lp-container lp-quote-wrap">
          <div class="lp-quote-info">
            <span class="lp-tag">Atendimento Consultivo</span>
            <h2>Quer tirar dúvidas ou montar um plano sob medida?</h2>
            <p>Preencha os dados da sua carteira de condomínios ao lado e nossa equipe responde direto no seu WhatsApp com a melhor condição para você começar hoje.</p>
            <div class="lp-quote-bullets">
              <div>✓ Implantação rápida em menos de 10 minutos</div>
              <div>✓ Treinamento inicial para você e sua equipe</div>
              <div>✓ Suporte direto via WhatsApp</div>
            </div>
          </div>

          <form class="lp-quote-form" onsubmit="submitLandingQuoteForm(event)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="form-group">
                <label for="lpQuoteName" class="form-label">Seu Nome</label>
                <input type="text" id="lpQuoteName" class="form-control" placeholder="Nome completo" required />
              </div>
              <div class="form-group">
                <label for="lpQuotePhone" class="form-label">WhatsApp</label>
                <input type="tel" id="lpQuotePhone" class="form-control" placeholder="(00) 00000-0000" required />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="form-group">
                <label for="lpQuoteCity" class="form-label">Cidade / Bairro</label>
                <input type="text" id="lpQuoteCity" class="form-control" placeholder="Ex: Santa Maria - RS" />
              </div>
              <div class="form-group">
                <label for="lpQuoteCondos" class="form-label">Quantos condomínios administra?</label>
                <input type="number" id="lpQuoteCondos" class="form-control" placeholder="Ex: 4" />
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
              <div class="form-group">
                <label for="lpQuoteUnits" class="form-label">Total de unidades</label>
                <input type="number" id="lpQuoteUnits" class="form-control" placeholder="Ex: 240" />
              </div>
              <div class="form-group">
                <label for="lpQuoteChallenge" class="form-label">Principal desafio hoje</label>
                <select id="lpQuoteChallenge" class="form-control">
                  <option value="Organizar vistorias e laudos">Organizar vistorias e laudos</option>
                  <option value="Centralizar chamados de moradores">Centralizar chamados de moradores</option>
                  <option value="Organizar documentos e comunicados">Organizar documentos e comunicados</option>
                  <option value="Escalar carteira de condomínios">Escalar carteira de condomínios</option>
                  <option value="Primeira plataforma profissional">Primeira plataforma profissional</option>
                </select>
              </div>
            </div>

            <button type="submit" class="lp-btn-emerald-lg" style="width:100%;">
              💬 Enviar Solicitação no WhatsApp
            </button>
          </form>
        </div>
      </section>
      </main>

      <!-- Rodapé -->
      <footer class="lp-footer">
        <div class="lp-container lp-footer-inner">
          <div>
            <strong>ProCondominios</strong>
            <span>Plataforma Web de Gestão para Síndicos Profissionais</span>
          </div>
          <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
            <a href="#lp-planos" onclick="event.preventDefault(); scrollToLandingSection('lp-planos')">Planos</a>
            <a href="javascript:void(0)" onclick="openPlatformQrModal('home')">📲 QR Code da Plataforma</a>
            <a href="javascript:void(0)" onclick="openPortalFromLanding('admin', 'login')">Acesso Síndico</a>
            <a href="javascript:void(0)" onclick="openPortalFromLanding('resident', 'login')">Acesso Condômino</a>
          </div>
        </div>
      </footer>

      <!-- Botão Flutuante de WhatsApp -->
      <a
        href="${getWhatsAppLink(defaultWaMsg)}"
        target="_blank"
        rel="noopener"
        class="lp-whatsapp-float"
        title="Falar no WhatsApp"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.46 0 .1 5.36.1 11.96c0 2.1.55 4.16 1.6 5.97L0 24l6.24-1.64a11.9 11.9 0 0 0 5.82 1.49h.01c6.6 0 11.96-5.36 11.96-11.96 0-3.2-1.25-6.2-3.51-8.41zm-8.46 18.35h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.22-3.7.97.99-3.61-.24-.37a9.9 9.9 0 0 1-1.52-5.26c0-5.47 4.45-9.92 9.93-9.92 2.65 0 5.14 1.03 7.01 2.91a9.85 9.85 0 0 1 2.91 7.01c0 5.47-4.46 9.92-9.96 9.92zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.71.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/></svg>
        <span>Falar no WhatsApp</span>
      </a>
    </div>
  `;
}
