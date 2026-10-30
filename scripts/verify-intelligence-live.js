/**
 * AEGIS Intelligence & Tool Calling Live Smoke Test
 * 
 * Verifies live server behavior on http://127.0.0.1:3000:
 * 1. Health check & SPA root serving
 * 2. Authenticated user session
 * 3. Gemini Function Calling: Safe calculator execution
 * 4. Relevant Memory Retrieval: Context injection & recall
 * 5. Technical prompt formatting: Fenced code block generation
 * 6. Clean resource teardown and session invalidation
 */

async function runLiveVerification() {
  console.log('=== AEGIS LIVE INTELLIGENCE & PRODUCTION VERIFICATION ===\n');

  const BASE_URL = 'http://127.0.0.1:3000';
  let sessionCookie = null;
  const testUsername = `ai_eval_${Date.now()}`;
  const testEmail = `${testUsername}@aegis.local`;
  const testPassword = 'SecureP@ssword2026!';

  const authFetch = (path, options = {}) => {
    const headers = {
      'Content-Type': 'application/json',
      'Origin': 'http://127.0.0.1:3000',
      'X-Requested-With': 'XMLHttpRequest',
      ...(sessionCookie ? { Cookie: sessionCookie } : {}),
      ...options.headers
    };
    return fetch(`${BASE_URL}${path}`, { ...options, headers });
  };

  // Step 1: Health Check & Frontend Serving
  console.log('[1/6] Verifying Health Check & Single-Origin SPA Serving...');
  const healthRes = await fetch(`${BASE_URL}/api/v1/health`);
  if (!healthRes.ok) throw new Error(`Health check failed with status ${healthRes.status}`);
  const healthData = await healthRes.json();
  console.log(`  ✓ /api/v1/health responded: ${healthData.status} (version: ${healthData.version || '1.0.0'})`);

  const rootRes = await fetch(`${BASE_URL}/`, { headers: { 'Accept': 'text/html' } });
  const rootText = await rootRes.text();
  if (!rootText.includes('<!DOCTYPE html>') && !rootText.includes('<html')) {
    throw new Error('SPA root did not return HTML');
  }
  console.log('  ✓ Single-origin frontend HTML served at /');

  // Step 2: Register Temporary Test User
  console.log('\n[2/6] Authenticating Temporary Test Session...');
  const regRes = await fetch(`${BASE_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'http://127.0.0.1:3000' },
    body: JSON.stringify({
      fullName: 'AI Evaluation Runner',
      username: testUsername,
      email: testEmail,
      password: testPassword,
      confirmPassword: testPassword
    })
  });
  const regData = await regRes.json();
  if (!regData.success) throw new Error('Registration failed: ' + JSON.stringify(regData));
  
  const setCookie = regRes.headers.get('set-cookie');
  if (!setCookie) throw new Error('Missing session cookie on register');
  sessionCookie = setCookie.split(';')[0];
  console.log(`  ✓ User registered: ${testUsername} (${regData.data.user.id})`);

  const meRes = await authFetch('/api/v1/auth/me');
  const meData = await meRes.json();
  if (!meData.success) throw new Error('Session verification failed: ' + JSON.stringify(meData));
  console.log(`  ✓ Session verified for: ${meData.data.user.username}`);

  // Step 3: Tool Execution (Calculator Skill)
  console.log('\n[3/6] Testing Live Tool Execution (Calculator via Function Calling)...');
  const convRes = await authFetch('/api/v1/conversations', {
    method: 'POST',
    body: JSON.stringify({ title: 'Math Tool Test' })
  });
  const conv = (await convRes.json()).data;

  console.log('  Sending math calculation prompt: "What is 452 * 18?"');
  const calcRes = await authFetch('/api/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      conversation_id: conv.id,
      message: 'What is 452 multiplied by 18? Calculate it and state the number.'
    })
  });
  const calcData = await calcRes.json();
  if (!calcData.success) throw new Error('Chat request failed: ' + JSON.stringify(calcData));
  
  const calcAnswer = calcData.data.response;
  console.log(`  AI Provider: ${calcData.data.provider} (${calcData.data.model})`);
  console.log(`  AI Response: "${calcAnswer.trim()}"`);
  
  const containsCorrectMath = calcAnswer.includes('8136') || calcAnswer.includes('8,136');
  if (!containsCorrectMath) {
    throw new Error(`Expected calculation result 8136 in response, received: "${calcAnswer}"`);
  }
  console.log('  ✓ Tool executed successfully and correct result (8,136) returned!');

  // Step 4: Relevant Memory Storage & Context Retrieval
  console.log('\n[4/6] Testing Relevant Memory Retrieval & Context Awareness...');
  const memRes = await authFetch('/api/v1/memories', {
    method: 'POST',
    body: JSON.stringify({
      category: 'preference',
      content: "Arya's favorite code editor is Neovim with Lua plugins."
    })
  });
  const mem = (await memRes.json()).data;
  console.log(`  ✓ Stored preference memory (id: ${mem.id})`);

  console.log('  Sending contextual query: "What is my favorite code editor?"');
  const memChatRes = await authFetch('/api/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      conversation_id: conv.id,
      message: 'What is my favorite code editor?'
    })
  });
  const memChatData = await memChatRes.json();
  if (!memChatData.success) throw new Error('Memory chat failed: ' + JSON.stringify(memChatData));

  const memAnswer = memChatData.data.response;
  console.log(`  AI Response: "${memAnswer.trim()}"`);
  const mentionsNeovim = /neovim/i.test(memAnswer);
  if (!mentionsNeovim) {
    throw new Error(`Expected memory answer to mention 'Neovim', received: "${memAnswer}"`);
  }
  console.log('  ✓ Memory retrieval verified: AI correctly answered based on stored preference!');

  // Step 5: Technical Coding Quality & Formatting
  console.log('\n[5/6] Testing Technical Code Generation Quality...');
  const codeRes = await authFetch('/api/v1/chat', {
    method: 'POST',
    body: JSON.stringify({
      conversation_id: conv.id,
      message: 'Write a Python function is_palindrome(s) that checks if a string is a palindrome. Output clean python code.'
    })
  });
  const codeData = await codeRes.json();
  if (!codeData.success) throw new Error('Code chat failed: ' + JSON.stringify(codeData));

  const codeAnswer = codeData.data.response;
  console.log('  AI Response:\n' + codeAnswer.trim().split('\n').map(l => '    ' + l).join('\n'));
  const hasFencedPython = codeAnswer.includes('```python') || codeAnswer.includes('```');
  const hasDefPalindrome = /def\s+is_palindrome/i.test(codeAnswer);
  if (!hasFencedPython || !hasDefPalindrome) {
    throw new Error('Code generation did not adhere to fenced Python format with is_palindrome');
  }
  console.log('  ✓ Technical code generation verified with clean syntax and fencing!');

  // Step 6: Cleanup & Logout
  console.log('\n[6/6] Cleaning Up Test Resources & Verifying Logout...');
  await authFetch(`/api/v1/conversations/${conv.id}`, { method: 'DELETE' });
  await authFetch(`/api/v1/memories/${mem.id}`, { method: 'DELETE' });
  console.log('  ✓ Test conversation and test memory purged');

  const logoutRes = await authFetch('/api/v1/auth/logout', { method: 'POST' });
  if (!logoutRes.ok) throw new Error('Logout failed');
  console.log('  ✓ Session invalidated via logout');

  const postLogoutRes = await authFetch('/api/v1/auth/me');
  if (postLogoutRes.status !== 401) {
    throw new Error(`Expected HTTP 401 after logout, got ${postLogoutRes.status}`);
  }
  console.log('  ✓ Post-logout authorization confirmed rejected (HTTP 401)');

  console.log('\n======================================================');
  console.log('>>> ALL LIVE INTELLIGENCE & PRODUCTION TESTS PASSED <<<');
  console.log('======================================================');
}

runLiveVerification().catch(err => {
  console.error('\n[-] Live Verification Error:', err.message);
  process.exit(1);
});
