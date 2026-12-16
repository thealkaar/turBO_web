import crypto from 'node:crypto';

const JWT_SECRET = process.env.AUTH_SECRET || 'alkaar-local-dev-secret-change-me';
const TOKEN_EXPIRY = '30d';

if (process.env.NODE_ENV === 'production' && (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32)) {
  throw new Error('AUTH_SECRET must be set to at least 32 characters in production.');
}

function base64urlEncode(str) {
  return Buffer.from(str).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function base64urlDecode(str) {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(base64, 'base64').toString();
}

export function createToken(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const exp = now + 30 * 24 * 60 * 60;
  const claims = { ...payload, iat: now, exp };
  const encodedHeader = base64urlEncode(JSON.stringify(header));
  const encodedClaims = base64urlEncode(JSON.stringify(claims));
  const signingInput = `${encodedHeader}.${encodedClaims}`;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(signingInput).digest();
  const encodedSignature = base64urlEncode(signature);
  return `${signingInput}.${encodedSignature}`;
}

export { TOKEN_EXPIRY };

export function verifyToken(token) {
  try {
    const [header, claims, signature] = token.split('.');
    if (!header || !claims || !signature) return null;
    const signingInput = `${header}.${claims}`;
    const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(signingInput).digest();
    const providedSignature = Buffer.from(signature.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
    if (expectedSignature.length !== providedSignature.length) return null;
    if (!crypto.timingSafeEqual(expectedSignature, providedSignature)) return null;
    const payload = JSON.parse(base64urlDecode(claims));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  req.user = payload;
  next();
}

export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) req.user = payload;
  }
  next();
}