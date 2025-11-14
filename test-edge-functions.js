#!/usr/bin/env node

const SUPABASE_URL = 'https://xbtugjitpnkcucsiqzkw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhidHVnaml0cG5rY3Vjc2lxemt3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk5NzI1MTMsImV4cCI6MjA3NTU0ODUxM30.g36kqiu-gmkZW9B8U-vUn2eQvZ-9Uas7HOil_mI1NeI';

async function testPortScanner() {
  console.log('\n=== Testing Port Scanner ===');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/port-scanner`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        target: 'scanme.nmap.org',
        profile: 'quick',
        customPorts: '',
        timing: 'T3',
        respectRobots: true,
        authorized: true,
      }),
    });

    console.log('Status:', response.status);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));

    if (response.ok) {
      console.log('✅ Port Scanner test PASSED');
      return data.jobId;
    } else {
      console.log('❌ Port Scanner test FAILED');
      return null;
    }
  } catch (error) {
    console.error('❌ Error testing port scanner:', error.message);
    return null;
  }
}

async function testWebFuzzer() {
  console.log('\n=== Testing Web Fuzzer ===');

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/web-fuzzer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        targetUrl: 'https://example.com',
        wordlist: 'small',
        depth: 1,
        concurrency: 5,
        extensions: ['html', 'php'],
        statusFilters: [200, 301, 302, 403],
        authorized: true,
      }),
    });

    console.log('Status:', response.status);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));

    if (response.ok) {
      console.log('✅ Web Fuzzer test PASSED');
      return data.jobId;
    } else {
      console.log('❌ Web Fuzzer test FAILED');
      return null;
    }
  } catch (error) {
    console.error('❌ Error testing web fuzzer:', error.message);
    return null;
  }
}

async function main() {
  console.log('🧪 Testing Edge Functions...');
  console.log('Supabase URL:', SUPABASE_URL);

  const scanJobId = await testPortScanner();

  // Wait a bit before testing the next one
  await new Promise(resolve => setTimeout(resolve, 2000));

  const fuzzJobId = await testWebFuzzer();

  console.log('\n=== Test Summary ===');
  console.log('Port Scanner Job ID:', scanJobId || 'FAILED');
  console.log('Web Fuzzer Job ID:', fuzzJobId || 'FAILED');

  if (scanJobId || fuzzJobId) {
    console.log('\n✅ At least one Edge Function is working!');
    console.log('💡 Check your browser console for detailed logs when running the app.');
  } else {
    console.log('\n❌ Both Edge Functions failed. Please check:');
    console.log('   1. Edge Functions are deployed');
    console.log('   2. Supabase credentials are correct');
    console.log('   3. Database tables exist');
  }
}

main();
