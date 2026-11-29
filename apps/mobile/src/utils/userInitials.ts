/**
 * Gera as iniciais exibidas no avatar do usuário (máx. 2 letras).
 * Retorna 'AG' (AutoGest) quando o nome não estiver disponível.
 */
export function getUserInitials(name?: string | null): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AG';
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
