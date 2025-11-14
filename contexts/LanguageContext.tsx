import React, { createContext, useContext, useState, useEffect } from 'react';
import { Platform } from 'react-native';

type Language = 'en' | 'es';

const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return await AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
    } else {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(key, value);
    }
  },
};

interface Translations {
  portScanner: {
    title: string;
    subtitle: string;
    targetConfig: string;
    targetLabel: string;
    targetPlaceholder: string;
    scanProfile: string;
    quick: string;
    top1000: string;
    full: string;
    customPorts: string;
    customPortsPlaceholder: string;
    authorized: string;
    startScan: string;
    stopScan: string;
    scanProgress: string;
    results: string;
    openPorts: string;
    port: string;
    protocol: string;
    state: string;
    service: string;
  };
  webFuzzer: {
    title: string;
    subtitle: string;
    targetConfig: string;
    targetUrl: string;
    targetUrlPlaceholder: string;
    wordlistSize: string;
    small: string;
    medium: string;
    large: string;
    depth: string;
    concurrency: string;
    extensions: string;
    extensionsPlaceholder: string;
    statusFilters: string;
    statusFiltersPlaceholder: string;
    authorized: string;
    startFuzzing: string;
    stopFuzzing: string;
    fuzzingProgress: string;
    results: string;
    found: string;
    path: string;
    httpCode: string;
    size: string;
    time: string;
    url: string;
  };
  vulnScanner: {
    title: string;
    subtitle: string;
    targetConfig: string;
    targetUrl: string;
    targetUrlPlaceholder: string;
    scanDepth: string;
    shallow: string;
    medium: string;
    deep: string;
    categories: string;
    xss: string;
    sqli: string;
    csrf: string;
    idor: string;
    lfi: string;
    authorized: string;
    startScan: string;
    stopScan: string;
    scanProgress: string;
    results: string;
    found: string;
    vulnerability: string;
    severity: string;
    endpoint: string;
    high: string;
    medium_severity: string;
    low: string;
    info: string;
  };
  history: {
    title: string;
    subtitle: string;
    recentScans: string;
    noScans: string;
    type: string;
    target: string;
    status: string;
    date: string;
    completed: string;
    failed: string;
    pending: string;
    running: string;
    portScan: string;
    webFuzz: string;
    vulnScan: string;
    viewReport: string;
    downloadReport: string;
  };
  common: {
    company: string;
    author: string;
    selectLanguage: string;
    english: string;
    spanish: string;
    error: string;
    success: string;
  };
}

const translations: Record<Language, Translations> = {
  en: {
    portScanner: {
      title: 'PORT SCANNER',
      subtitle: 'Network reconnaissance and port enumeration',
      targetConfig: 'Target Configuration',
      targetLabel: 'Target IP/Hostname',
      targetPlaceholder: 'e.g., 192.168.1.1 or example.com',
      scanProfile: 'Scan Profile',
      quick: 'Quick',
      top1000: 'Top1000',
      full: 'Full',
      customPorts: 'Custom Ports (optional, comma-separated)',
      customPortsPlaceholder: 'e.g., 80,443,8080',
      authorized: 'I am authorized to scan this target',
      startScan: 'Start Scan',
      stopScan: 'Stop Scan',
      scanProgress: 'Scan Progress',
      results: 'Results',
      openPorts: 'open ports',
      port: 'Port',
      protocol: 'Protocol',
      state: 'State',
      service: 'Service',
    },
    webFuzzer: {
      title: 'WEB FUZZER',
      subtitle: 'Directory and file discovery enumeration',
      targetConfig: 'Target Configuration',
      targetUrl: 'Target URL',
      targetUrlPlaceholder: 'https://example.com',
      wordlistSize: 'Wordlist Size',
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
      depth: 'Depth',
      concurrency: 'Concurrency',
      extensions: 'File Extensions (comma-separated)',
      extensionsPlaceholder: 'php,html,txt',
      statusFilters: 'Status Code Filters',
      statusFiltersPlaceholder: '200,301,302,403',
      authorized: 'I am authorized to fuzz this target',
      startFuzzing: 'Start Fuzzing',
      stopFuzzing: 'Stop Fuzzing',
      fuzzingProgress: 'Fuzzing Progress',
      results: 'Results',
      found: 'found',
      path: 'Path',
      httpCode: 'HTTP Code',
      size: 'Size',
      time: 'Time',
      url: 'URL',
    },
    vulnScanner: {
      title: 'VULNERABILITY SCANNER',
      subtitle: 'Web application security testing',
      targetConfig: 'Target Configuration',
      targetUrl: 'Target URL',
      targetUrlPlaceholder: 'https://example.com',
      scanDepth: 'Scan Depth',
      shallow: 'Shallow',
      medium: 'Medium',
      deep: 'Deep',
      categories: 'Vulnerability Categories',
      xss: 'XSS - Cross-Site Scripting',
      sqli: 'SQLi - SQL Injection',
      csrf: 'CSRF - Cross-Site Request Forgery',
      idor: 'IDOR - Insecure Direct Object References',
      lfi: 'LFI - Local File Inclusion',
      authorized: 'I am authorized to test this target',
      startScan: 'Start Vulnerability Scan',
      stopScan: 'Stop Scan',
      scanProgress: 'Scanning Progress',
      results: 'Vulnerabilities Found',
      found: 'vulnerabilities',
      vulnerability: 'Vulnerability',
      severity: 'Severity',
      endpoint: 'Endpoint',
      high: 'HIGH',
      medium_severity: 'MEDIUM',
      low: 'LOW',
      info: 'INFO',
    },
    history: {
      title: 'SCAN HISTORY',
      subtitle: 'View and manage previous scans',
      recentScans: 'Recent Scans',
      noScans: 'No scans yet',
      type: 'Type',
      target: 'Target',
      status: 'Status',
      date: 'Date',
      completed: 'Completed',
      failed: 'Failed',
      pending: 'Pending',
      running: 'Running',
      portScan: 'Port Scan',
      webFuzz: 'Web Fuzzer',
      vulnScan: 'Vulnerability Scan',
      viewReport: 'View Report',
      downloadReport: 'Download Report',
    },
    common: {
      company: 'Menárguez_IA_Solutions',
      author: 'by Ignacio Menarguez',
      selectLanguage: 'Select Language',
      english: 'English',
      spanish: 'Spanish',
      error: 'Error',
      success: 'Success',
    },
  },
  es: {
    portScanner: {
      title: 'ESCÁNER DE PUERTOS',
      subtitle: 'Reconocimiento de red y enumeración de puertos',
      targetConfig: 'Configuración del Objetivo',
      targetLabel: 'IP/Nombre de Host',
      targetPlaceholder: 'ej., 192.168.1.1 o ejemplo.com',
      scanProfile: 'Perfil de Escaneo',
      quick: 'Rápido',
      top1000: 'Top1000',
      full: 'Completo',
      customPorts: 'Puertos Personalizados (opcional, separados por comas)',
      customPortsPlaceholder: 'ej., 80,443,8080',
      authorized: 'Estoy autorizado para escanear este objetivo',
      startScan: 'Iniciar Escaneo',
      stopScan: 'Detener Escaneo',
      scanProgress: 'Progreso del Escaneo',
      results: 'Resultados',
      openPorts: 'puertos abiertos',
      port: 'Puerto',
      protocol: 'Protocolo',
      state: 'Estado',
      service: 'Servicio',
    },
    webFuzzer: {
      title: 'FUZZER WEB',
      subtitle: 'Descubrimiento de directorios y archivos',
      targetConfig: 'Configuración del Objetivo',
      targetUrl: 'URL del Objetivo',
      targetUrlPlaceholder: 'https://ejemplo.com',
      wordlistSize: 'Tamaño de Wordlist',
      small: 'Pequeño',
      medium: 'Mediano',
      large: 'Grande',
      depth: 'Profundidad',
      concurrency: 'Concurrencia',
      extensions: 'Extensiones de Archivo (separadas por comas)',
      extensionsPlaceholder: 'php,html,txt',
      statusFilters: 'Filtros de Código de Estado',
      statusFiltersPlaceholder: '200,301,302,403',
      authorized: 'Estoy autorizado para fuzzear este objetivo',
      startFuzzing: 'Iniciar Fuzzing',
      stopFuzzing: 'Detener Fuzzing',
      fuzzingProgress: 'Progreso del Fuzzing',
      results: 'Resultados',
      found: 'encontrados',
      path: 'Ruta',
      httpCode: 'Código HTTP',
      size: 'Tamaño',
      time: 'Tiempo',
      url: 'URL',
    },
    vulnScanner: {
      title: 'ESCÁNER DE VULNERABILIDADES',
      subtitle: 'Pruebas de seguridad de aplicaciones web',
      targetConfig: 'Configuración del Objetivo',
      targetUrl: 'URL del Objetivo',
      targetUrlPlaceholder: 'https://ejemplo.com',
      scanDepth: 'Profundidad del Escaneo',
      shallow: 'Superficial',
      medium: 'Medio',
      deep: 'Profundo',
      categories: 'Categorías de Vulnerabilidades',
      xss: 'XSS - Cross-Site Scripting',
      sqli: 'SQLi - Inyección SQL',
      csrf: 'CSRF - Cross-Site Request Forgery',
      idor: 'IDOR - Referencias Directas a Objetos Inseguros',
      lfi: 'LFI - Inclusión de Archivos Locales',
      authorized: 'Estoy autorizado para probar este objetivo',
      startScan: 'Iniciar Escaneo de Vulnerabilidades',
      stopScan: 'Detener Escaneo',
      scanProgress: 'Progreso del Escaneo',
      results: 'Vulnerabilidades Encontradas',
      found: 'vulnerabilidades',
      vulnerability: 'Vulnerabilidad',
      severity: 'Severidad',
      endpoint: 'Endpoint',
      high: 'ALTA',
      medium_severity: 'MEDIA',
      low: 'BAJA',
      info: 'INFO',
    },
    history: {
      title: 'HISTORIAL DE ESCANEOS',
      subtitle: 'Ver y gestionar escaneos anteriores',
      recentScans: 'Escaneos Recientes',
      noScans: 'Aún no hay escaneos',
      type: 'Tipo',
      target: 'Objetivo',
      status: 'Estado',
      date: 'Fecha',
      completed: 'Completado',
      failed: 'Fallido',
      pending: 'Pendiente',
      running: 'En ejecución',
      portScan: 'Escaneo de Puertos',
      webFuzz: 'Fuzzer Web',
      vulnScan: 'Escaneo de Vulnerabilidades',
      viewReport: 'Ver Reporte',
      downloadReport: 'Descargar Reporte',
    },
    common: {
      company: 'Menárguez_IA_Solutions',
      author: 'por Ignacio Menárguez',
      selectLanguage: 'Seleccionar Idioma',
      english: 'Inglés',
      spanish: 'Español',
      error: 'Error',
      success: 'Éxito',
    },
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLanguage = await storage.getItem('app_language');
      if (savedLanguage === 'en' || savedLanguage === 'es') {
        setLanguageState(savedLanguage);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const setLanguage = async (lang: Language) => {
    try {
      await storage.setItem('app_language', lang);
      setLanguageState(lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
