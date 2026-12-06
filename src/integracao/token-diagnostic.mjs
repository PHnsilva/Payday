// Inspeção de metadados, não validação de assinatura JWT. O recurso valida o token.
// Nunca retornar o token, identificadores, upstream_claims ou dados do titular.
export function inspectTokenMetadata(tokens, client, resource, now = Date.now()) {
  const reportedScopes = typeof tokens.scope === 'string' ? tokens.scope.split(/\s+/).filter(Boolean).sort() : [];
  let claims;
  try {
    if (typeof tokens.access_token !== 'string' || tokens.access_token.split('.').length !== 3) throw new Error();
    claims = JSON.parse(Buffer.from(tokens.access_token.split('.')[1], 'base64url').toString('utf8'));
    if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw new Error();
  } catch { return {format:'opaque_or_unreadable',reportedScopes,signatureVerifiedLocally:false}; }
  const claimScopes = typeof claims.scope === 'string' ? claims.scope.split(/\s+/).filter(Boolean).sort() : [];
  return {
    format:'jwt', reportedScopes, claimScopes,
    scopesAgree:JSON.stringify(reportedScopes) === JSON.stringify(claimScopes),
    issuerMatches:claims.iss === resource,
    audienceMatches:(Array.isArray(claims.aud) ? claims.aud : [claims.aud]).includes(resource),
    clientMatches:typeof client.client_id === 'string' && claims.client_id === client.client_id,
    notExpired:Number.isFinite(claims.exp) && claims.exp * 1000 > now,
    signatureVerifiedLocally:false
  };
}
