import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getConfig, getHealth, getScenarios } from '../services/api';
import { getApiErrorMessage } from '../utils/formatters';

const CloudWiseContext = createContext(null);

export function CloudWiseProvider({ children }) {
  const [config, setConfig] = useState(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState(null);

  const [health, setHealth] = useState(null);
  const [apiConnected, setApiConnected] = useState(false);

  const [scenarios, setScenarios] = useState([]);
  const [scenariosLoading, setScenariosLoading] = useState(true);
  const [scenariosError, setScenariosError] = useState(null);

  // Holds the most recently evaluated workload (from New Workload or a loaded scenario)
  const [activeEvaluation, setActiveEvaluation] = useState(null);

  // Transient UI toast notification
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadConfigAndHealth = useCallback(async () => {
    setConfigLoading(true);
    setConfigError(null);
    try {
      const [cfg, hlth] = await Promise.all([getConfig(), getHealth()]);
      setConfig(cfg);
      setHealth(hlth);
      setApiConnected(true);
    } catch (err) {
      setConfigError(getApiErrorMessage(err));
      setApiConnected(false);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  const refreshScenarios = useCallback(async () => {
    setScenariosLoading(true);
    setScenariosError(null);
    try {
      const list = await getScenarios();
      setScenarios(list);
      // If user has not yet evaluated a workload in this session, surface the latest saved one
      setActiveEvaluation((prev) => (prev ? prev : list[0] || null));
    } catch (err) {
      setScenarios([]);
      setScenariosError(getApiErrorMessage(err));
    } finally {
      setScenariosLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfigAndHealth();
    refreshScenarios();
  }, [loadConfigAndHealth, refreshScenarios]);

  return (
    <CloudWiseContext.Provider
      value={{
        config,
        configLoading,
        configError,
        health,
        apiConnected,
        scenarios,
        scenariosLoading,
        scenariosError,
        activeEvaluation,
        setActiveEvaluation,
        refreshScenarios,
        loadConfigAndHealth,
        toast,
        setToast,
        showToast,
      }}
    >
      {children}
    </CloudWiseContext.Provider>
  );
}

export function useCloudWise() {
  const ctx = useContext(CloudWiseContext);
  if (!ctx) {
    throw new Error('useCloudWise must be used inside a CloudWiseProvider');
  }
  return ctx;
}
