import React, { lazy } from 'react';
// 👇 AQUI ESTAVA O ERRO! Adicionei o 'Navigate' na importação!
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

// PÁGINAS
import Login from '../pages/Auth';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import ResetPassword from '../pages/Auth/ResetPassword';
import Helpdesk from '../pages/Helpdesk';
import Documents from '../pages/Documents';
import Agenda from '../pages/Agenda';
import Layout from '../components/Layout';


const Dashboard = lazy(() => import('../pages/Dashboard'));
const Customers = lazy(() => import('../pages/Customers'));
const Dre = lazy(() => import('../pages/Dre'));
const Financial = lazy(() => import('../pages/Financial'));
const Profile = lazy(() => import('../pages/Profile'));
const Audit = lazy(() => import('../pages/Audit'));
const ApiKeys = lazy(() => import('../pages/ApiKeys'));
const Privacy = lazy(() => import('../pages/Privacy'));
const Team = lazy(() => import('../pages/Team'));
const Home = lazy(() => import('../pages/Home'));
const Competence = lazy(() => import('../pages/Competence'));
const DocumentRequests = lazy(() => import('../pages/DocumentRequests'));

// --- COMPONENTES DE PROTEÇÃO ---

// Início: o gestor vê o novo início do escritório; o cliente, o portal dele.
const StartPage = () => {
  const { user } = useAuth();
  return user?.role === 'CLIENT' ? <Dashboard /> : <Home />;
};

const PrivateRoute = ({ children }) => {
  const { signed, loading } = useAuth();
  if (loading) return <div>Carregando...</div>;
  return signed ? children : <Navigate to="/" />;
};

const PublicRoute = ({ children }) => {
  const { signed } = useAuth();
  return signed ? <Navigate to="/app" /> : children;
};

// --- ROTAS ---

const AppRoutes = () => {
  return (
    <HashRouter>
      <AuthProvider>
        <Toaster position="top-right" toastOptions={{ duration: 3000, style: { background: 'var(--bg-ffffff, #fff)', color: 'var(--fg-2d3748, #363636)' } }} />

        <Routes>
          {/* ================================================== */}
          {/* GRUPO 1: PÁGINAS PÚBLICAS (SEM LAYOUT)             */}
          {/* ================================================== */}

          <Route path="/" element={
            <PublicRoute><Login /></PublicRoute>
          } />

          <Route path="/register" element={
            <PublicRoute><Register /></PublicRoute>
          } />

          <Route path="/forgot-password" element={
            <PublicRoute><ForgotPassword /></PublicRoute>
          } />

          <Route path="/reset-password" element={
            <PublicRoute><ResetPassword /></PublicRoute>
          } />

          {/* ================================================== */}
          {/* GRUPO 2: PÁGINAS DO SISTEMA (COM LAYOUT / SIDEBAR) */}
          {/* ================================================== */}

          <Route path="/app" element={
            <PrivateRoute><Layout /></PrivateRoute>
          }>
            <Route index element={<StartPage />} />
            <Route path="competencia" element={<Competence />} />
            <Route path="pedidos" element={<DocumentRequests />} />
            <Route path="apikeys" element={<ApiKeys />} />
            <Route path="clientes" element={<Customers />} />
            <Route path="dre" element={<Dre />} />
            {/* endereço antigo do DRE, para quem salvou o link */}
            <Route path="servicos" element={<Navigate to="/app/dre" replace />} />
            <Route path="financeiro" element={<Financial />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="helpdesk" element={<Helpdesk />} />
            <Route path="documentos" element={<Documents />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="equipe" element={<Team />} />
            <Route path="privacidade" element={<Privacy />} />
            <Route path="auditoria" element={<Audit />} />

          </Route>

        </Routes>
      </AuthProvider>
    </HashRouter>
  );
};

export { AppRoutes };
export default AppRoutes;