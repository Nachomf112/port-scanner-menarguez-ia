interface CompanyInfo {
  name: string;
  author: string;
  website: string;
  email: string;
}

interface JobInfo {
  id: string;
  type: string;
  target: string;
  status: string;
  created_at: string;
  completed_at?: string;
}

interface PortScanResult {
  host: string;
  port: number;
  protocol: string;
  state: string;
  service?: string;
  version?: string;
}

interface WebFuzzResult {
  url: string;
  path: string;
  status_code: number;
  content_length: number;
  response_time: number;
}

interface VulnerabilityResult {
  vulnerability_type: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  cvss_score?: number;
  cve_id?: string;
  affected_url?: string;
  evidence?: string;
  remediation?: string;
  owasp_category?: string;
}

const getCompanyInfo = (): CompanyInfo => ({
  name: process.env.EXPO_PUBLIC_COMPANY_NAME || 'Menárguez_IA_Solutions',
  author: process.env.EXPO_PUBLIC_COMPANY_AUTHOR || 'Ignacio Menárguez',
  website: process.env.EXPO_PUBLIC_COMPANY_WEBSITE || 'https://www.menarguez-ia.com',
  email: process.env.EXPO_PUBLIC_COMPANY_EMAIL || 'info@imenarguez-ia.com',
});

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const generatePortScanTable = (results: PortScanResult[]): string => {
  const rows = results
    .map(
      (r) => `
    <tr>
      <td>${r.host}</td>
      <td><span class="port">${r.port}</span></td>
      <td>${r.protocol}</td>
      <td><span class="badge badge-${r.state === 'open' ? 'success' : 'warning'}">${r.state}</span></td>
      <td>${r.service || '-'}</td>
      <td>${r.version || '-'}</td>
    </tr>
  `
    )
    .join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Host</th>
          <th>Puerto</th>
          <th>Protocolo</th>
          <th>Estado</th>
          <th>Servicio</th>
          <th>Versión</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
};

const getStatusCodeInfo = (statusCode: number): { description: string; category: string } => {
  if (statusCode >= 200 && statusCode < 300) {
    const descriptions: Record<number, string> = {
      200: 'OK - Solicitud exitosa',
      201: 'Created - Recurso creado exitosamente',
      202: 'Accepted - Solicitud aceptada para procesamiento',
      204: 'No Content - Solicitud exitosa sin contenido',
    };
    return {
      description: descriptions[statusCode] || 'Éxito - Solicitud procesada correctamente',
      category: 'success'
    };
  } else if (statusCode >= 300 && statusCode < 400) {
    const descriptions: Record<number, string> = {
      301: 'Moved Permanently - Recurso movido permanentemente',
      302: 'Found - Redirección temporal',
      304: 'Not Modified - Recurso no modificado desde la última solicitud',
    };
    return {
      description: descriptions[statusCode] || 'Redirección - El recurso se encuentra en otra ubicación',
      category: 'warning'
    };
  } else if (statusCode >= 400 && statusCode < 500) {
    const descriptions: Record<number, string> = {
      400: 'Bad Request - Solicitud malformada o inválida',
      401: 'Unauthorized - Autenticación requerida o credenciales inválidas',
      403: 'Forbidden - Acceso denegado, incluso con autenticación',
      404: 'Not Found - Recurso no encontrado en el servidor',
      405: 'Method Not Allowed - Método HTTP no permitido para este recurso',
      429: 'Too Many Requests - Demasiadas solicitudes en poco tiempo',
    };
    return {
      description: descriptions[statusCode] || 'Error del Cliente - Problema con la solicitud',
      category: 'danger'
    };
  } else if (statusCode >= 500) {
    const descriptions: Record<number, string> = {
      500: 'Internal Server Error - Error interno del servidor',
      501: 'Not Implemented - Funcionalidad no implementada',
      502: 'Bad Gateway - Respuesta inválida del servidor upstream',
      503: 'Service Unavailable - Servidor temporalmente no disponible',
      504: 'Gateway Timeout - Tiempo de espera agotado con servidor upstream',
    };
    return {
      description: descriptions[statusCode] || 'Error del Servidor - El servidor no pudo procesar la solicitud',
      category: 'danger'
    };
  }
  return { description: 'Código no estándar', category: 'warning' };
};

const generateWebFuzzTable = (results: WebFuzzResult[]): string => {
  const rows = results
    .map((r) => {
      const statusInfo = getStatusCodeInfo(r.status_code);
      return `
    <tr>
      <td><code>${r.path}</code></td>
      <td>
        <span class="badge badge-${statusInfo.category}">${r.status_code}</span>
        <div class="status-info">${statusInfo.description}</div>
      </td>
      <td>${(r.content_length / 1024).toFixed(2)} KB</td>
      <td>${r.response_time.toFixed(0)} ms</td>
      <td><a href="${r.url}" target="_blank" class="link">Ver</a></td>
    </tr>
  `;
    })
    .join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Ruta</th>
          <th>Código HTTP</th>
          <th>Tamaño</th>
          <th>Tiempo</th>
          <th>URL</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
};

const getSeverityBadgeClass = (severity: string): string => {
  switch (severity) {
    case 'critical':
      return 'critical';
    case 'high':
      return 'danger';
    case 'medium':
      return 'warning';
    case 'low':
      return 'info';
    case 'info':
      return 'secondary';
    default:
      return 'secondary';
  }
};

const generateVulnerabilityTable = (results: VulnerabilityResult[]): string => {
  const rows = results
    .map(
      (r) => `
    <tr>
      <td><span class="badge badge-${getSeverityBadgeClass(r.severity)}">${r.severity.toUpperCase()}</span></td>
      <td><strong>${r.title}</strong></td>
      <td>${r.description}</td>
      <td>${r.cvss_score ? `<strong>${r.cvss_score}</strong>` : '-'}</td>
      <td>${r.owasp_category || '-'}</td>
      <td>${r.affected_url ? `<code class="small">${r.affected_url}</code>` : '-'}</td>
    </tr>
    ${r.evidence || r.remediation ? `
    <tr class="detail-row">
      <td colspan="6">
        ${r.evidence ? `<div class="vuln-detail"><strong>Evidencia:</strong> <code>${r.evidence}</code></div>` : ''}
        ${r.remediation ? `<div class="vuln-detail"><strong>Remediación:</strong> ${r.remediation}</div>` : ''}
      </td>
    </tr>
    ` : ''}
  `
    )
    .join('');

  return `
    <table class="vuln-table">
      <thead>
        <tr>
          <th>Severidad</th>
          <th>Vulnerabilidad</th>
          <th>Descripción</th>
          <th>CVSS</th>
          <th>OWASP</th>
          <th>URL Afectada</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;
};

export const generateHTMLReport = (
  job: JobInfo,
  results: PortScanResult[] | WebFuzzResult[] | VulnerabilityResult[]
): string => {
  const company = getCompanyInfo();
  const isPortScan = job.type === 'port_scan';
  const isWebFuzz = job.type === 'web_fuzz';
  const isVulnScan = job.type === 'vuln_scan';

  const summary = {
    total: results.length,
    openPorts: isPortScan ? (results as PortScanResult[]).filter(r => r.state === 'open').length : 0,
    successfulUrls: isWebFuzz ? (results as WebFuzzResult[]).filter(r => r.status_code >= 200 && r.status_code < 300).length : 0,
    critical: isVulnScan ? (results as VulnerabilityResult[]).filter(r => r.severity === 'critical').length : 0,
    high: isVulnScan ? (results as VulnerabilityResult[]).filter(r => r.severity === 'high').length : 0,
    medium: isVulnScan ? (results as VulnerabilityResult[]).filter(r => r.severity === 'medium').length : 0,
    low: isVulnScan ? (results as VulnerabilityResult[]).filter(r => r.severity === 'low').length : 0,
  };

  const resultsTable = isPortScan
    ? generatePortScanTable(results as PortScanResult[])
    : isWebFuzz
    ? generateWebFuzzTable(results as WebFuzzResult[])
    : generateVulnerabilityTable(results as VulnerabilityResult[]);

  const duration = job.completed_at
    ? Math.round((new Date(job.completed_at).getTime() - new Date(job.created_at).getTime()) / 1000)
    : 0;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reporte de Seguridad - ${job.type === 'port_scan' ? 'Escaneo de Puertos' : job.type === 'web_fuzz' ? 'Fuzzing Web' : 'Análisis de Vulnerabilidades'}</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
      color: #e0e0e0;
      padding: 40px 20px;
      line-height: 1.6;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: rgba(255, 255, 255, 0.05);
      backdrop-filter: blur(10px);
      border-radius: 20px;
      border: 1px solid rgba(0, 255, 65, 0.3);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      overflow: hidden;
    }

    .header {
      background: linear-gradient(135deg, #00ff41 0%, #00cc33 100%);
      color: #0a0e27;
      padding: 40px;
      text-align: center;
      border-bottom: 3px solid #00ff41;
    }

    .company-name {
      font-size: 2.5em;
      font-weight: bold;
      margin-bottom: 10px;
      text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
    }

    .company-tagline {
      font-size: 1.2em;
      opacity: 0.9;
      margin-bottom: 20px;
    }

    .company-details {
      display: flex;
      justify-content: center;
      gap: 30px;
      flex-wrap: wrap;
      font-size: 0.95em;
    }

    .company-details a {
      color: #0a0e27;
      text-decoration: none;
      font-weight: 600;
    }

    .report-title {
      background: rgba(0, 0, 0, 0.3);
      padding: 30px;
      border-bottom: 2px solid rgba(0, 255, 65, 0.3);
    }

    .report-title h1 {
      font-size: 2em;
      color: #00ff41;
      margin-bottom: 10px;
    }

    .report-meta {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 15px;
      margin-top: 20px;
    }

    .meta-item {
      background: rgba(0, 0, 0, 0.3);
      padding: 15px;
      border-radius: 10px;
      border-left: 4px solid #00ff41;
    }

    .meta-label {
      font-size: 0.85em;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .meta-value {
      font-size: 1.1em;
      color: #fff;
      font-weight: 600;
      margin-top: 5px;
    }

    .content {
      padding: 40px;
    }

    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .summary-card {
      background: linear-gradient(135deg, rgba(0, 255, 65, 0.1) 0%, rgba(0, 255, 65, 0.05) 100%);
      border: 2px solid rgba(0, 255, 65, 0.3);
      border-radius: 15px;
      padding: 25px;
      text-align: center;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }

    .summary-card:hover {
      transform: translateY(-5px);
      box-shadow: 0 10px 30px rgba(0, 255, 65, 0.2);
    }

    .summary-number {
      font-size: 3em;
      font-weight: bold;
      color: #00ff41;
      text-shadow: 0 0 20px rgba(0, 255, 65, 0.5);
    }

    .summary-label {
      font-size: 1.1em;
      color: #ccc;
      margin-top: 10px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .results-section {
      margin-top: 40px;
    }

    .section-title {
      font-size: 1.8em;
      color: #00ff41;
      margin-bottom: 25px;
      padding-bottom: 15px;
      border-bottom: 2px solid rgba(0, 255, 65, 0.3);
    }

    table {
      width: 100%;
      border-collapse: collapse;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 10px;
      overflow: hidden;
    }

    thead {
      background: rgba(0, 255, 65, 0.2);
    }

    th {
      padding: 15px;
      text-align: left;
      color: #00ff41;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 0.9em;
      letter-spacing: 1px;
    }

    td {
      padding: 12px 15px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    tbody tr {
      transition: background 0.2s ease;
    }

    tbody tr:hover {
      background: rgba(0, 255, 65, 0.1);
    }

    .badge {
      display: inline-block;
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 0.85em;
      font-weight: 600;
      text-transform: uppercase;
    }

    .badge-success {
      background: rgba(0, 255, 65, 0.2);
      color: #00ff41;
      border: 1px solid #00ff41;
    }

    .badge-warning {
      background: rgba(255, 193, 7, 0.2);
      color: #ffc107;
      border: 1px solid #ffc107;
    }

    .badge-danger {
      background: rgba(255, 65, 54, 0.2);
      color: #ff4136;
      border: 1px solid #ff4136;
    }

    .badge-critical {
      background: rgba(139, 0, 0, 0.3);
      color: #ff0000;
      border: 2px solid #ff0000;
      font-weight: 700;
    }

    .badge-info {
      background: rgba(33, 150, 243, 0.2);
      color: #2196f3;
      border: 1px solid #2196f3;
    }

    .badge-secondary {
      background: rgba(158, 158, 158, 0.2);
      color: #9e9e9e;
      border: 1px solid #9e9e9e;
    }

    .detail-row {
      background: rgba(0, 0, 0, 0.2);
    }

    .vuln-detail {
      padding: 10px;
      margin: 5px 0;
      line-height: 1.6;
    }

    .vuln-detail strong {
      color: #00ff41;
      display: block;
      margin-bottom: 5px;
    }

    .vuln-detail code {
      display: block;
      background: rgba(0, 0, 0, 0.3);
      padding: 10px;
      border-radius: 5px;
      margin-top: 5px;
      white-space: pre-wrap;
      word-wrap: break-word;
    }

    .small {
      font-size: 0.85em;
    }

    .port {
      color: #00ff41;
      font-weight: bold;
      font-family: 'Courier New', monospace;
    }

    code {
      background: rgba(0, 0, 0, 0.5);
      padding: 4px 8px;
      border-radius: 5px;
      font-family: 'Courier New', monospace;
      color: #00ff41;
    }

    .link {
      color: #00ff41;
      text-decoration: none;
      font-weight: 600;
    }

    .link:hover {
      text-decoration: underline;
    }

    .status-info {
      font-size: 0.8em;
      color: #999;
      margin-top: 5px;
      line-height: 1.4;
      font-style: italic;
    }

    .footer {
      background: rgba(0, 0, 0, 0.3);
      padding: 30px;
      text-align: center;
      border-top: 2px solid rgba(0, 255, 65, 0.3);
      margin-top: 40px;
    }

    .footer-text {
      color: #888;
      font-size: 0.9em;
    }

    .footer-disclaimer {
      margin-top: 20px;
      padding: 20px;
      background: rgba(255, 65, 54, 0.1);
      border: 1px solid rgba(255, 65, 54, 0.3);
      border-radius: 10px;
      font-size: 0.85em;
      color: #ff8a80;
    }

    @media print {
      body {
        background: white;
        color: black;
      }

      .container {
        box-shadow: none;
        border: 1px solid #ddd;
      }

      .summary-card:hover {
        transform: none;
      }

      tbody tr:hover {
        background: transparent;
      }
    }

    @media (max-width: 768px) {
      .company-details {
        flex-direction: column;
        gap: 10px;
      }

      .summary {
        grid-template-columns: 1fr;
      }

      table {
        font-size: 0.85em;
      }

      th, td {
        padding: 10px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="company-name">${company.name}</div>
      <div class="company-tagline">Security Assessment & Penetration Testing</div>
      <div class="company-details">
        <span>👤 ${company.author}</span>
        <span>🌐 <a href="${company.website}" target="_blank">${company.website}</a></span>
        <span>📧 <a href="mailto:${company.email}">${company.email}</a></span>
      </div>
    </div>

    <div class="report-title">
      <h1>${job.type === 'port_scan' ? '🛡️ Reporte de Escaneo de Puertos' : job.type === 'web_fuzz' ? '🔍 Reporte de Fuzzing Web' : '🛡️ Reporte de Análisis de Vulnerabilidades'}</h1>
      <div class="report-meta">
        <div class="meta-item">
          <div class="meta-label">Target</div>
          <div class="meta-value">${job.target}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">ID del Trabajo</div>
          <div class="meta-value">${job.id.substring(0, 8)}...</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Estado</div>
          <div class="meta-value">${job.status.toUpperCase()}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Fecha de Inicio</div>
          <div class="meta-value">${formatDate(job.created_at)}</div>
        </div>
        ${job.completed_at ? `
        <div class="meta-item">
          <div class="meta-label">Fecha de Finalización</div>
          <div class="meta-value">${formatDate(job.completed_at)}</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Duración</div>
          <div class="meta-value">${duration}s</div>
        </div>
        ` : ''}
      </div>
    </div>

    <div class="content">
      <div class="summary">
        <div class="summary-card">
          <div class="summary-number">${summary.total}</div>
          <div class="summary-label">${isPortScan ? 'Puertos Escaneados' : isWebFuzz ? 'URLs Encontradas' : 'Vulnerabilidades'}</div>
        </div>
        ${isPortScan ? `
        <div class="summary-card">
          <div class="summary-number">${summary.openPorts}</div>
          <div class="summary-label">Puertos Abiertos</div>
        </div>
        <div class="summary-card">
          <div class="summary-number">${summary.total - summary.openPorts}</div>
          <div class="summary-label">Puertos Filtrados</div>
        </div>
        ` : isVulnScan ? `
        <div class="summary-card">
          <div class="summary-number">${summary.critical}</div>
          <div class="summary-label">Críticas</div>
        </div>
        <div class="summary-card">
          <div class="summary-number">${summary.high}</div>
          <div class="summary-label">Altas</div>
        </div>
        <div class="summary-card">
          <div class="summary-number">${summary.medium}</div>
          <div class="summary-label">Medias</div>
        </div>
        <div class="summary-card">
          <div class="summary-number">${summary.low}</div>
          <div class="summary-label">Bajas</div>
        </div>
        ` : `
        <div class="summary-card">
          <div class="summary-number">${summary.successfulUrls}</div>
          <div class="summary-label">URLs Exitosas</div>
        </div>
        <div class="summary-card">
          <div class="summary-number">${summary.total - summary.successfulUrls}</div>
          <div class="summary-label">URLs con Error</div>
        </div>
        `}
      </div>

      <div class="results-section">
        <h2 class="section-title">📊 Resultados Detallados</h2>
        ${resultsTable}
      </div>
    </div>

    <div class="footer">
      <p class="footer-text">
        Reporte generado por <strong>${company.name}</strong><br>
        Fecha de generación: ${formatDate(new Date().toISOString())}
      </p>
      <div class="footer-disclaimer">
        <strong>⚠️ AVISO LEGAL:</strong> Este reporte es confidencial y está destinado únicamente al uso autorizado.
        El escaneo de seguridad se realizó con autorización explícita del propietario del sistema.
        Cualquier uso no autorizado está estrictamente prohibido y puede ser ilegal.
      </div>
    </div>
  </div>
</body>
</html>`;
};
