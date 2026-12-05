import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/temel.css';
import './styles/arayuz/jetonlar.css';
import './styles/arayuz/bilesen.css';
import './styles/arayuz/gecis.css';
import './styles/arayuz/masa.css';
import './styles/arayuz/masa-kart.css';
import './styles/arayuz/masa-tahta.css';
import './styles/arayuz/masa-parti.css';
import { arayuzUygula, kayitliArayuz } from './temalar/arayuz';
import { izlemeBaslat } from './services/izle';

arayuzUygula(kayitliArayuz());
izlemeBaslat();

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined); });
}
