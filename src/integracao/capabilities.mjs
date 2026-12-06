// Escopos funcionais reunidos para o escopo aprovado. Não autoriza transações.
export const PROJECT_SCOPES = Object.freeze([
  'openid', 'wallet.read', 'piggy_bank.read', 'piggy_bank.write', 'pix.read', 'pix.write'
]);

export function assessCapabilities(tools, scope = '') {
  if (!Array.isArray(tools) || tools.some(tool => typeof tool?.name !== 'string')) throw new Error('Catálogo inválido.');
  const granted = new Set(scope.split(/\s+/).filter(Boolean));
  const requireReview = tools.filter(tool => tool.annotations?.readOnlyHint !== true).map(tool => tool.name);
  return {
    toolCount: tools.length,
    declaredReadOnlyCount: tools.length - requireReview.length,
    toolsRequiringContractReview: requireReview,
    missingProjectScopes: PROJECT_SCOPES.filter(item => !granted.has(item)),
    transactionalStatus: tools.length === 0 ? 'empty_catalog' : requireReview.length === 0 ? 'not_exposed' : 'requires_contract_review',
    writesEnabled: false
  };
}
