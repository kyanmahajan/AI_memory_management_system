function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface AuthorizePageProps {
  clientId: string;
  clientName: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
  scope: string;
  resource: string;
  error?: string;
  email?: string;
  project?: string;
}

export function renderAuthorizePage(props: AuthorizePageProps): string {
  const errBlock = props.error
    ? `<div class="error" role="alert">${escapeHtml(props.error)}</div>`
    : '';
  let redirectHost = props.redirectUri;
  try {
    redirectHost = new URL(props.redirectUri).host;
  } catch {
    // keep raw string if malformed
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Authorize ${escapeHtml(props.clientName)} — MemLayer</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      background: #0a0a0c;
      color: #f4f4f6;
      background-image: radial-gradient(circle at 50% 0%, rgba(79, 70, 229, 0.16), transparent 48%);
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #111114;
      border: 1px solid #27272e;
      border-radius: 12px;
      padding: 28px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04);
    }
    .brand {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-bottom: 20px;
    }
    .logo {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      background: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.28);
    }
    .brand-name { font-size: 16px; font-weight: 600; letter-spacing: -0.02em; }
    h1 { font-size: 18px; font-weight: 600; text-align: center; letter-spacing: -0.02em; }
    .subtitle {
      margin-top: 6px;
      font-size: 13px;
      color: #a1a1aa;
      text-align: center;
      line-height: 1.5;
    }
    .subtitle strong { color: #f4f4f6; }
    .scopes {
      margin: 18px 0;
      padding: 12px 14px;
      background: #18181c;
      border: 1px solid #27272e;
      border-radius: 8px;
      font-size: 12.5px;
      color: #d4d4d8;
    }
    .scopes-title {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #868794;
      margin-bottom: 8px;
    }
    .scope-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 3px 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }
    .dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #34d399;
      flex-shrink: 0;
    }
    .error {
      margin-bottom: 14px;
      padding: 10px 12px;
      border-radius: 7px;
      background: rgba(225, 29, 72, 0.14);
      border: 1px solid rgba(251, 113, 133, 0.3);
      color: #fb7185;
      font-size: 12.5px;
    }
    label {
      display: block;
      font-size: 12px;
      font-weight: 500;
      color: #e4e4e7;
      margin-bottom: 6px;
    }
    input[type="email"], input[type="password"], input[type="text"] {
      width: 100%;
      height: 38px;
      padding: 0 12px;
      border-radius: 6px;
      border: 1px solid #656674;
      background: #18181c;
      color: #f4f4f6;
      font-size: 13px;
      outline: none;
      margin-bottom: 14px;
    }
    input:focus { border-color: #818cf8; box-shadow: 0 0 0 2px rgba(99,102,241,0.28); }
    button {
      width: 100%;
      height: 40px;
      border: none;
      border-radius: 6px;
      background: #4f46e5;
      color: #fff;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.16);
      transition: background 150ms ease;
    }
    button:hover { background: #5b54f0; }
    .footer {
      margin-top: 16px;
      text-align: center;
      font-size: 11.5px;
      color: #868794;
      line-height: 1.5;
    }
    code { color: #a5b4fc; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  </style>
</head>
<body>
  <main class="card">
    <div class="brand">
      <div class="logo" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 1.75L14 5.25L8 8.75L2 5.25L8 1.75Z" fill="white" fill-opacity="0.95"/>
          <path d="M2 8.25L8 11.75L14 8.25" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.78"/>
          <path d="M2 11.25L8 14.75L14 11.25" stroke="white" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.46"/>
        </svg>
      </div>
      <span class="brand-name">MemLayer</span>
    </div>

    <h1>Connect ${escapeHtml(props.clientName)}</h1>
    <p class="subtitle">
      Sign in with your MemLayer account to grant <strong>${escapeHtml(props.clientName)}</strong> access to your project memory.
    </p>

    <div class="scopes">
      <div class="scopes-title">Requested MCP Tools</div>
      <div class="scope-item"><span class="dot"></span>get_context — browse chunk metadata, subheadings &amp; content</div>
      <div class="scope-item"><span class="dot"></span>push_context — inspect chunk metadata, create or update chunks</div>
    </div>

    ${errBlock}

    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(props.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(props.redirectUri)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(props.codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(props.codeChallengeMethod)}" />
      <input type="hidden" name="state" value="${escapeHtml(props.state)}" />
      <input type="hidden" name="scope" value="${escapeHtml(props.scope)}" />
      <input type="hidden" name="resource" value="${escapeHtml(props.resource)}" />

      <label for="project">Project Name or Slug</label>
      <input id="project" name="project" type="text" required placeholder="e.g. my-app or Payments API" value="${escapeHtml(props.project ?? '')}" />
      <p style="margin:-9px 0 14px;font-size:11.5px;color:#868794;line-height:1.4;">
        This agent will only access chunks inside this project. Created automatically if it doesn't exist yet.
      </p>

      <label for="email">MemLayer Email</label>
      <input id="email" name="email" type="email" required autocomplete="email" placeholder="you@company.com" value="${escapeHtml(props.email ?? '')}" />

      <label for="password">Password</label>
      <input id="password" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password" />

      <button type="submit">Sign In &amp; Authorize</button>
    </form>

    <p class="footer">
      Redirecting to <code>${escapeHtml(redirectHost)}</code>.<br/>
      You can revoke access anytime from <strong>API Keys</strong>.
    </p>
  </main>
</body>
</html>`;
}
