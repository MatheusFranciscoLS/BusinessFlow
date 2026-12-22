import React from 'react';
import { Link } from 'react-router-dom';
import { Card, SecondaryButton } from './ui';

// O escritório precisa de uma empresa escolhida para quase todas as telas.
export default function NoCompany({ failed }) {
  return (
    <Card role="alert" style={{ maxWidth: 480, margin: '40px auto', textAlign: 'center' }}>
      {failed ? (
        <>
          <p style={{ marginBottom: 12 }}>Não foi possível carregar suas empresas.</p>
          <SecondaryButton type="button" onClick={() => window.location.reload()}>Tentar de novo</SecondaryButton>
        </>
      ) : (
        <p>Cadastre uma empresa primeiro, em <Link to="/app/perfil">Configurações</Link>.</p>
      )}
    </Card>
  );
}
