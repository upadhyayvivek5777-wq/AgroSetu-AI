import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AppProvider } from './context/AppContext.jsx';
import './index.css';

// Koi page error de to khaali safed screen nahi aayegi.
// Saaf message aur dobara try karne ka button dikhega.
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error('AgroSetu AI page error:', error); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main style={{ maxWidth: 560, margin: '40px auto', padding: 20, fontFamily: 'sans-serif' }}>
        <h1>🌱 AgroSetu AI</h1>
        <p>Website me kuch galat ho gaya. Purani kaali window band karke START-AgroSetu.bat dobara chalao, fir ye button dabao.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ padding: '10px 18px', fontSize: 16 }}>Dobara try karo / Reload</button>
      </main>
    );
  }
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode><ErrorBoundary><BrowserRouter><AppProvider><App /></AppProvider></BrowserRouter></ErrorBoundary></React.StrictMode>
);
