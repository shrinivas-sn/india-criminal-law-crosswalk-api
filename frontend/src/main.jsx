import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppContent } from './App';
import { OriginProvider } from './lib/site';
import './index.css';

const rootEl = document.getElementById('root');
const tree = (
  <React.StrictMode>
    <OriginProvider value="">
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </OriginProvider>
  </React.StrictMode>
);

if (rootEl.hasChildNodes()) {
  ReactDOM.hydrateRoot(rootEl, tree);
} else {
  ReactDOM.createRoot(rootEl).render(tree);
}
