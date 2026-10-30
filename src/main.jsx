import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { ChatProvider } from './contexts/ChatContext';
import { LocaleProvider } from './contexts/LocaleContext';
import { PushProvider } from './lib/push/PushProvider';
import { ThemeProvider } from './contexts/ThemeContext';
import { PageTitleProvider } from './contexts/PageTitleContext';
import './index.css';
import './styles/calm.css';

import ErrorBoundary from './components/ErrorBoundary';
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
        <LocaleProvider>
          <PushProvider>
          <ChatProvider>
            <ErrorBoundary><PageTitleProvider><App /></PageTitleProvider></ErrorBoundary>
            <ToastContainer position="top-center" autoClose={2500} />
          </ChatProvider>
        </PushProvider>
        </LocaleProvider>
      </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
);
