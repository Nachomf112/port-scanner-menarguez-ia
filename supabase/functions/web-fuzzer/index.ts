import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { processIPForLogging } from "../_shared/ipAnonymization.ts";
import { validateAndNormalizeURL, sanitizePath, RATE_LIMITS } from "../_shared/validation.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface WebFuzzRequest {
  targetUrl: string;
  wordlist: string;
  depth?: number;
  concurrency?: number;
  extensions?: string[];
  statusFilters?: number[];
  authorized?: boolean;
}

interface FuzzResult {
  path: string;
  statusCode: number;
  contentLength?: number;
  responseTime?: number;
}

// Predefined wordlists
const WORDLISTS: Record<string, string[]> = {
  small: [
    'admin', 'api', 'assets', 'backup', 'config', 'css', 'dashboard',
    'data', 'db', 'debug', 'dev', 'docs', 'downloads', 'files',
    'images', 'img', 'js', 'login', 'logs', 'media', 'old',
    'private', 'public', 'scripts', 'static', 'temp', 'test',
    'tmp', 'upload', 'uploads', 'user', 'users', 'wp-admin',
  ],
  medium: [
    'admin', 'administrator', 'api', 'app', 'assets', 'auth', 'backup',
    'backups', 'bin', 'blog', 'cache', 'cgi-bin', 'config', 'content',
    'css', 'dashboard', 'data', 'database', 'db', 'debug', 'default',
    'dev', 'dist', 'doc', 'docs', 'download', 'downloads', 'errors',
    'files', 'forum', 'help', 'home', 'images', 'img', 'include',
    'includes', 'index', 'install', 'js', 'lib', 'libs', 'login',
    'logout', 'logs', 'mail', 'media', 'members', 'modules', 'news',
    'old', 'panel', 'php', 'phpmyadmin', 'private', 'public', 'scripts',
    'search', 'secret', 'secure', 'server', 'service', 'setup', 'site',
    'sql', 'src', 'static', 'stats', 'storage', 'store', 'style',
    'styles', 'support', 'sys', 'system', 'temp', 'template', 'templates',
    'test', 'testing', 'tmp', 'tools', 'upload', 'uploads', 'user',
    'users', 'util', 'utils', 'web', 'webmail', 'website', 'wp-admin',
    'wp-content', 'wp-includes', 'www',
  ],
  large: [
    'about', 'account', 'accounts', 'action', 'actions', 'activate',
    'admin', 'administration', 'administrator', 'ajax', 'analytics',
    'api', 'app', 'application', 'apps', 'archive', 'archives',
    'asset', 'assets', 'auth', 'authenticate', 'authentication',
    'authorize', 'backup', 'backups', 'base', 'bin', 'blog',
    'cache', 'cart', 'categories', 'category', 'cgi', 'cgi-bin',
    'checkout', 'class', 'classes', 'client', 'clients', 'cms',
    'common', 'component', 'components', 'config', 'configuration',
    'connect', 'contact', 'content', 'control', 'controller',
    'core', 'css', 'dashboard', 'data', 'database', 'db',
    'debug', 'default', 'delete', 'demo', 'dev', 'devel',
    'develop', 'developer', 'development', 'dir', 'directory',
    'dist', 'doc', 'docs', 'document', 'documents', 'domain',
    'download', 'downloads', 'edit', 'editor', 'email', 'error',
    'errors', 'event', 'events', 'example', 'examples', 'export',
    'external', 'faq', 'feed', 'file', 'files', 'filter',
    'folder', 'fonts', 'footer', 'form', 'forms', 'forum',
    'forums', 'framework', 'function', 'functions', 'gallery',
    'gateway', 'global', 'graphics', 'group', 'groups', 'guest',
    'handler', 'header', 'help', 'helper', 'helpers', 'home',
    'host', 'html', 'http', 'icon', 'icons', 'image', 'images',
    'img', 'import', 'include', 'includes', 'index', 'info',
    'information', 'init', 'install', 'installation', 'internal',
    'item', 'items', 'java', 'javascript', 'js', 'json', 'language',
    'languages', 'layout', 'layouts', 'lib', 'libraries', 'library',
    'libs', 'link', 'links', 'list', 'load', 'loader', 'local',
    'locale', 'location', 'log', 'login', 'logout', 'logs',
    'mail', 'main', 'manage', 'management', 'manager', 'media',
    'member', 'members', 'menu', 'message', 'messages', 'misc',
    'mobile', 'model', 'models', 'module', 'modules', 'my',
    'mysql', 'navigation', 'network', 'new', 'news', 'newsletter',
    'node', 'oauth', 'object', 'objects', 'old', 'option',
    'options', 'order', 'orders', 'output', 'page', 'pages',
    'panel', 'password', 'path', 'payment', 'php', 'phpmyadmin',
    'plugin', 'plugins', 'portal', 'post', 'posts', 'preview',
    'private', 'process', 'product', 'products', 'profile',
    'profiles', 'project', 'projects', 'public', 'query',
    'queue', 'readme', 'redirect', 'register', 'registration',
    'report', 'reports', 'request', 'require', 'required',
    'resource', 'resources', 'response', 'result', 'results',
    'robots', 'root', 'route', 'routes', 'rss', 'script',
    'scripts', 'search', 'secret', 'secure', 'security', 'server',
    'service', 'services', 'session', 'sessions', 'setting',
    'settings', 'setup', 'share', 'shared', 'shop', 'show',
    'sign', 'signin', 'signup', 'site', 'sitemap', 'source',
    'sql', 'src', 'ssl', 'static', 'stats', 'statistics',
    'status', 'storage', 'store', 'style', 'styles', 'stylesheet',
    'stylesheets', 'submit', 'support', 'system', 'tag', 'tags',
    'task', 'tasks', 'temp', 'template', 'templates', 'temporary',
    'test', 'testing', 'theme', 'themes', 'ticket', 'tickets',
    'tmp', 'tool', 'tools', 'track', 'tracking', 'transfer',
    'type', 'types', 'update', 'updates', 'upload', 'uploads',
    'url', 'user', 'username', 'users', 'util', 'utilities',
    'utility', 'utils', 'validate', 'validation', 'validator',
    'value', 'values', 'vendor', 'version', 'video', 'videos',
    'view', 'views', 'web', 'webmail', 'website', 'widget',
    'widgets', 'wiki', 'wordpress', 'work', 'wp-admin',
    'wp-content', 'wp-includes', 'www', 'xml',
  ],
};

function isPrivateURL(url: string): boolean {
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname;
    
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return true;
    }
    
    const parts = hostname.split('.').map(Number);
    if (parts.length === 4 && !parts.some(isNaN)) {
      return (
        parts[0] === 10 ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168)
      );
    }
    
    return false;
  } catch {
    return false;
  }
}

async function fuzzPath(baseUrl: string, path: string, extensions: string[]): Promise<FuzzResult[]> {
  const results: FuzzResult[] = [];
  const pathsToTry = [path, ...extensions.map(ext => `${path}.${ext}`)];
  
  for (const testPath of pathsToTry) {
    try {
      const startTime = Date.now();
      const url = `${baseUrl.replace(/\/$/, '')}/${testPath}`;
      
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        redirect: 'manual',
      });
      
      clearTimeout(timeout);
      
      const responseTime = Date.now() - startTime;
      const contentLength = parseInt(response.headers.get('content-length') || '0');
      
      if (response.status !== 404) {
        results.push({
          path: testPath,
          statusCode: response.status,
          contentLength,
          responseTime,
        });
      }
    } catch (error) {
      // Ignore errors (timeouts, connection refused, etc.)
    }
  }
  
  return results;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const {
      targetUrl,
      wordlist,
      depth = 1,
      concurrency = 5,
      extensions = [],
      statusFilters = [200, 201, 301, 302, 403],
      authorized = false,
    }: WebFuzzRequest = await req.json();

    // Validate input
    if (!targetUrl) {
      return new Response(
        JSON.stringify({ error: 'Target URL is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Validate and normalize URL with SSRF protection
    const urlValidation = validateAndNormalizeURL(targetUrl);
    if (!urlValidation.valid) {
      return new Response(
        JSON.stringify({ error: urlValidation.error }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Process IP for GDPR-compliant logging
    const { anonymizedIP, hashedIP } = await processIPForLogging(req);

    // Create job record with anonymized IP
    const { data: job, error: jobError } = await supabaseClient
      .from('jobs')
      .insert({
        job_type: 'web_fuzz',
        target: urlValidation.url!.origin + urlValidation.url!.pathname,
        status: 'running',
        config: { wordlist, depth, concurrency, extensions, statusFilters },
        requester_ip: anonymizedIP,
        requester_ip_hash: hashedIP,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (jobError || !job) {
      throw new Error('Failed to create job');
    }

    // Start background processing
    const processFuzzing = async () => {
      try {
        const words = WORDLISTS[wordlist] || WORDLISTS.small;
        const totalWords = words.length;
        let processedWords = 0;

        // Fuzz paths with rate limiting
        const rateLimit = RATE_LIMITS.web_fuzzer;
        const batchSize = Math.min(concurrency * 2, rateLimit.maxConcurrentScans);
        const delayMs = rateLimit.delayBetweenRequests;

        for (let i = 0; i < words.length; i += batchSize) {
          const batch = words.slice(i, i + batchSize);
          const promises = batch.map(word => fuzzPath(targetUrl, word, extensions));
          const batchResults = await Promise.all(promises);

          // Batch insert results for better performance
          const resultsToInsert = [];
          for (const results of batchResults) {
            for (const result of results) {
              if (statusFilters.includes(result.statusCode)) {
                resultsToInsert.push({
                  job_id: job.id,
                  path: result.path,
                  status_code: result.statusCode,
                  content_length: result.contentLength,
                  response_time: result.responseTime,
                });
              }
            }
          }

          // Batch insert
          if (resultsToInsert.length > 0) {
            await supabaseClient.from('web_fuzz_results').insert(resultsToInsert);
          }

          processedWords += batch.length;
          const progress = Math.round((processedWords / totalWords) * 100);

          // Update progress every batch
          await supabaseClient
            .from('jobs')
            .update({ progress })
            .eq('id', job.id);
        }

        // Mark job as completed
        await supabaseClient
          .from('jobs')
          .update({
            status: 'completed',
            progress: 100,
            completed_at: new Date().toISOString(),
          })
          .eq('id', job.id);
      } catch (error) {
        console.error('Background processing error:', error);
        await supabaseClient
          .from('jobs')
          .update({
            status: 'failed',
            error_message: error.message || 'Processing failed',
            completed_at: new Date().toISOString(),
          })
          .eq('id', job.id);
      }
    };

    // Start processing in background (don't await)
    processFuzzing();

    // Return immediately with job ID
    return new Response(
      JSON.stringify({
        jobId: job.id,
        status: 'started',
        message: 'Fuzzing started in background',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in web-fuzzer:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});