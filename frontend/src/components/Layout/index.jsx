import React, { useState, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import useSWR from 'swr';
import {
  LayoutDashboard, Users, DollarSign, LogOut, Calendar, Menu, X,
  Settings, CircleUser, Building2, PieChart, LifeBuoy, FolderLock, ShieldAlert, ShieldCheck, UsersRound, Grid3x3, FileInput
} from 'lucide-react';

import {
  Container, SidebarContainer, MainContent, Logo, NavMenu,
  StyledNavLink, LogoutButton, MobileHeader, HamburgerButton, Overlay,
  CompanySelector, BellRow
} from './styles';
import NotificationBell from '../NotificationBell';
import GlobalSearch from '../GlobalSearch';
import ThemeToggle from '../ThemeToggle';
import LoadError from '../LoadError';
import NoCompany from '../NoCompany';

const fetcher = (url) => api.get(url).then(res => res.data);

export default function Layout() {
  const { signOut, user, companies = [], selectedCompany, companiesFailed, changeCompany } = useAuth();
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => setIsOpen(!isOpen);
  const closeMenu = () => setIsOpen(false);

  const isClient = user?.role === 'CLIENT';
  const needsCompany = !isClient && !selectedCompany && !['/app/perfil', '/app/privacidade'].includes(pathname);
  const activeCompanyId = isClient ? user?.companyAccessId : selectedCompany?.id;

  // Consultas de Notificações (SWR)
  const badgeQuery = user && activeCompanyId
    ? `/tickets/unread-count?companyId=${activeCompanyId}&role=${user.role}&userEmail=${user.email}`
    : null;
  const { data: unreadData } = useSWR(badgeQuery, fetcher, { refreshInterval: 60000 });
  const helpdeskCount = unreadData?.count || 0;

  const agendaQuery = user && activeCompanyId
    ? `/tasks/alerts?companyId=${activeCompanyId}&role=${user.role}&userEmail=${user.email}`
    : null;
  const { data: agendaAlerts } = useSWR(agendaQuery, fetcher, { refreshInterval: 60000 });
  const agendaCount = agendaAlerts?.total || 0;

  return (
    <Container>
      <MobileHeader>
        <Logo style={{ fontSize: 20, margin: 0 }}>Business<span>Flow</span></Logo>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <GlobalSearch isClient={isClient} user={user} companyId={activeCompanyId} />
          <NotificationBell isClient={isClient} companyId={activeCompanyId} align="right" />
          <HamburgerButton onClick={toggleMenu} aria-label="Menu">{isOpen ? <X size={24} /> : <Menu size={24} />}</HamburgerButton>
        </div>
      </MobileHeader>

      {isOpen && <Overlay onClick={closeMenu} />}

      <SidebarContainer $isOpen={isOpen}>
        <div>
          <BellRow>
            <Logo>Business<span>Flow</span></Logo>
            <div style={{ alignItems: 'center' }}>
              <GlobalSearch isClient={isClient} user={user} companyId={activeCompanyId} />
              <NotificationBell isClient={isClient} companyId={activeCompanyId} align="right" />
            </div>
          </BellRow>

          {!isClient && companies?.length > 0 && (
            <div style={{ marginBottom: 32 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--fg-a0aec0, #66748a)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, fontWeight: 700 }}>
                <Building2 size={14} /> Empresa Ativa
              </div>
              <CompanySelector aria-label="Empresa ativa" value={selectedCompany?.id || ''} onChange={(e) => changeCompany(e.target.value)}>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </CompanySelector>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 40 }}>
            {/* Borda azul iluminada e fundo de vidro */}
            <div style={{ width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--bd-60a5fa, #60a5fa)', boxShadow: '0 0 10px rgba(96, 165, 250, 0.2)' }}>
              {user?.avatarUrl ? (
                <img src={`${api.defaults.baseURL.replace('/api', '')}${user.avatarUrl}`} alt="User" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <CircleUser size={28} color="#cbd5e1" strokeWidth={1.5} />
              )}
            </div>
            <div style={{ color: 'var(--fg-94a3b8, #64748b)', fontSize: 13, fontWeight: 500 }}>
              {isClient ? 'Área do Cliente' : 'Olá,'} <br />
              <strong style={{ color: 'white', fontSize: 14 }}>{user?.name || 'Gestor'}</strong>
            </div>
          </div>

          <NavMenu>
            {/* O "Dashboard" agora é o nosso Início universal */}
            <StyledNavLink to="/app" end onClick={closeMenu}>
              <LayoutDashboard size={20} /> Início
            </StyledNavLink>

            {!isClient && (
              <StyledNavLink to="/app/competencia" onClick={closeMenu}>
                <Grid3x3 size={20} /> Competência do mês
              </StyledNavLink>
            )}

            {!isClient && (
              <StyledNavLink to="/app/pedidos" onClick={closeMenu}>
                <FileInput size={20} /> Pedidos de documentos
              </StyledNavLink>
            )}

            {!isClient && (
              <StyledNavLink to="/app/clientes" onClick={closeMenu}>
                <Users size={20} /> Clientes (CRM)
              </StyledNavLink>
            )}

            <StyledNavLink to="/app/documentos" onClick={closeMenu}>
              <FolderLock size={20} /> Cofre Digital
            </StyledNavLink>

            {/* De burocracia para inteligência executiva */}
            {!isClient && (
              <StyledNavLink to="/app/dre" onClick={closeMenu}>
                <PieChart size={20} /> Resultados (DRE)
              </StyledNavLink>
            )}

            {/* Clareza na comunicação */}
            <StyledNavLink to="/app/helpdesk" onClick={closeMenu}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><LifeBuoy size={20} /> Suporte e Chat</div>
                {helpdeskCount > 0 && <span style={{ background: '#dc2626', color: 'white', fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '12px', boxShadow: '0 2px 6px rgba(239, 68, 68, 0.5)' }}>{helpdeskCount}</span>}
              </div>
            </StyledNavLink>

            {/* Foco em execução */}
            <StyledNavLink to="/app/agenda" onClick={closeMenu}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Calendar size={20} /> Tarefas e Prazos</div>
                {agendaCount > 0 && <span style={{ background: '#dc2626', color: 'white', fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '12px', boxShadow: '0 2px 6px rgba(239, 68, 68, 0.5)' }}>{agendaCount}</span>}
              </div>
            </StyledNavLink>

            <StyledNavLink to="/app/financeiro" onClick={closeMenu}>
              <DollarSign size={20} /> Financeiro
            </StyledNavLink>

            {!isClient && (
              <StyledNavLink to="/app/auditoria" onClick={closeMenu}>
                <ShieldAlert size={20} /> Segurança (Logs)
              </StyledNavLink>
            )}

            {!isClient && (
              <StyledNavLink to="/app/equipe" onClick={closeMenu}>
                <UsersRound size={20} /> Equipe
              </StyledNavLink>
            )}

            <StyledNavLink to="/app/privacidade" onClick={closeMenu}>
              <ShieldCheck size={20} /> Privacidade
            </StyledNavLink>

            {!isClient && (
              <StyledNavLink to="/app/perfil" onClick={closeMenu}>
                <Settings size={20} /> Configurações
              </StyledNavLink>
            )}
          </NavMenu>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <ThemeToggle />
          <LogoutButton onClick={signOut}>
            <LogOut size={18} /> Sair do Sistema
          </LogoutButton>
        </div>
      </SidebarContainer>

      <MainContent>
        {user?.email?.toLowerCase().endsWith('@businessflow.demo') && (
          <div style={{ background: 'var(--bg-ebf8ff, #ebf8ff)', border: '1px solid var(--bd-bee3f8, #bee3f8)', borderRadius: 8, marginBottom: 16, color: 'var(--fg-2c5282, #2c5282)', padding: '8px 12px', fontSize: 13, fontWeight: 600, textAlign: 'center' }}>
            Modo demonstração: dados fictícios e somente leitura. Nada do que você clicar é salvo.
          </div>
        )}
        <LoadError key={pathname}>
        <Suspense fallback={
          <div style={{ padding: 40, color: 'var(--fg-a0aec0, #66748a)', display: 'flex', justifyContent: 'center' }}>Carregando módulo...</div>
        }>
          {needsCompany ? <NoCompany failed={companiesFailed} /> : <Outlet />}
        </Suspense>
        </LoadError>
      </MainContent>
    </Container>
  );
}