import React, { useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import store from './store/store';
import { fetchHCPs } from './store/hcpSlice';
import { fetchInteractions } from './store/interactionsSlice';
import { setActiveView, clearNotification } from './store/uiSlice';
import Sidebar from './components/Sidebar';
import LogInteractionScreen from './components/LogInteractionScreen';
import InteractionHistory from './components/InteractionHistory';
import Dashboard from './components/Dashboard';
import './styles/global.css';

function AppContent() {
  const dispatch = useDispatch();
  const { activeView, notification } = useSelector(s => s.ui);

  useEffect(() => {
    dispatch(fetchHCPs());
    dispatch(fetchInteractions());
  }, [dispatch]);

  useEffect(() => {
    if (notification) {
      const t = setTimeout(() => dispatch(clearNotification()), 3500);
      return () => clearTimeout(t);
    }
  }, [notification, dispatch]);

  return (
    <div className="app">
      <Sidebar activeView={activeView} setActiveView={(v) => dispatch(setActiveView(v))} />
      <div className="main-content">
        {activeView === 'log' && <LogInteractionScreen />}
        {activeView === 'history' && <InteractionHistory />}
        {activeView === 'dashboard' && <Dashboard />}
      </div>

      {notification && (
        <div className={`notification ${notification.type || 'info'}`}>
          {notification.type === 'success' && <span>✓</span>}
          {notification.type === 'error' && <span>✗</span>}
          {notification.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}
