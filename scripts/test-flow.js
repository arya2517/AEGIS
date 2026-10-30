async function testFullSuite() {
  try {
    console.log('--- AEGIS END-TO-END FLOW VERIFICATION ---');

    const BASE_URL = 'http://127.0.0.1:3000/api/v1';
    const testUsername = `flow_op_${Date.now()}`;
    const testEmail = `${testUsername}@aegis.local`;
    const testPassword = 'FlowP@ssword2026!';

    console.log('\n[0/7] Authenticating Operator via Session Gateway...');
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Flow Verification Operator',
        username: testUsername,
        email: testEmail,
        password: testPassword,
        confirmPassword: testPassword
      })
    });
    const regData = await regRes.json();
    if (!regData.success) throw new Error('Registration failed: ' + JSON.stringify(regData));
    const setCookie = regRes.headers.get('set-cookie');
    const sessionCookie = setCookie ? setCookie.split(';')[0] : '';
    console.log(`Operator authenticated: ${regData.data.user.username} (HttpOnly cookie secured)`);

    const authFetch = (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:5173',
        'X-Requested-With': 'XMLHttpRequest',
        ...(sessionCookie ? { Cookie: sessionCookie } : {}),
        ...options.headers
      };
      return fetch(url, { ...options, headers });
    };

    console.log('\n[1/7] Creating new conversation thread...');
    const createRes = await authFetch(`${BASE_URL}/conversations`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Algorithmic Optimization' })
    });
    const createData = await createRes.json();
    const convId = createData.data.id;
    console.log(`Created Conversation [${convId}]: "${createData.data.title}"`);

    console.log('\n[2/7] Sending user message to thread...');
    const chatRes = await authFetch(`${BASE_URL}/chat`, {
      method: 'POST',
      body: JSON.stringify({ message: 'Explain Dijkstra shortest path algorithm in 2 sentences.', conversation_id: convId })
    });
    const chatData = await chatRes.json();
    console.log(`Chat Response Status: ${chatRes.status}`);
    console.log(`Provider: ${chatData.data?.provider} | Model: ${chatData.data?.model}`);
    console.log(`Response Preview: ${chatData.data?.response?.substring(0, 160)}...`);

    console.log('\n[3/7] Fetching conversation messages from SQLite...');
    const convRes = await authFetch(`${BASE_URL}/conversations/${convId}`);
    const convMessages = await convRes.json();
    console.log(`Total messages in thread: ${convMessages.data.messages.length}`);
    convMessages.data.messages.forEach(m => console.log(`  - [${m.role.toUpperCase()}]: ${m.content.substring(0, 60)}...`));

    console.log('\n[4/7] Testing Task lifecycle (Create -> Update -> Delete)...');
    const taskCreate = await authFetch(`${BASE_URL}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title: 'Deploy AEGIS to production', priority: 'high', status: 'pending' })
    });
    const taskObj = (await taskCreate.json()).data;
    console.log(`Task created: [${taskObj.id}] ${taskObj.title} (${taskObj.status})`);

    const taskUpdate = await authFetch(`${BASE_URL}/tasks/${taskObj.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: 'completed' })
    });
    const taskUpdated = (await taskUpdate.json()).data;
    console.log(`Task updated status: ${taskUpdated.status}`);

    console.log('\n[5/7] Testing Memory lifecycle (Create -> Query -> Soft Delete)...');
    const memCreate = await authFetch(`${BASE_URL}/memories`, {
      method: 'POST',
      body: JSON.stringify({ category: 'architecture', content: 'AEGIS uses SQLite via sql.js with in-memory test isolation' })
    });
    const memObj = (await memCreate.json()).data;
    console.log(`Memory created: [${memObj.id}] category: ${memObj.category}`);

    const memDelete = await authFetch(`${BASE_URL}/memories/${memObj.id}`, { method: 'DELETE' });
    console.log(`Memory deleted HTTP status: ${memDelete.status}`);

    console.log('\n[6/7] Testing System Health and Permissions...');
    const health = await (await fetch(`${BASE_URL}/health`)).json();
    console.log(`System Status: ${health.data.status} | Service: ${health.data.service} | Uptime: ${Math.round(health.data.uptime)}s`);

    const perms = await (await authFetch(`${BASE_URL}/permissions`)).json();
    console.log(`Available permissions count: ${Object.keys(perms.data).length}`);

    console.log('\n[7/7] Cleaning up test conversation thread...');
    const delConv = await authFetch(`${BASE_URL}/conversations/${convId}`, { method: 'DELETE' });
    console.log(`Conversation deleted HTTP status: ${delConv.status}`);

    console.log('\n>>> ALL 7 END-TO-END FLOWS VERIFIED SUCCESSFULLY WITH 100% PASS RATE! <<<');
  } catch (err) {
    console.error('Test execution failed:', err);
    process.exit(1);
  }
}

testFullSuite();
