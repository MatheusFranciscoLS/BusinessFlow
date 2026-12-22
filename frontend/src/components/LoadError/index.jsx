import React from 'react';

// Sem isto, um erro numa tela deixa o site inteiro em branco.
export default class LoadError extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ padding: 40, textAlign: 'center' }}>
        <p style={{ marginBottom: 16 }}>Não foi possível abrir esta tela.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}>
          Recarregar
        </button>
      </div>
    );
  }
}
