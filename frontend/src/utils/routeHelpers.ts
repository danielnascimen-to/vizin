export type AppTab = 'mural' | 'servicos' | 'cursos' | 'meus' | 'perfil' | 'moderacao' | 'usuarios';

export const TAB_TO_PATH: Record<AppTab, string> = {
  mural: '/mural',
  servicos: '/servicos',
  cursos: '/cursos',
  meus: '/meus-negocios',
  perfil: '/meu-perfil',
  moderacao: '/moderacao',
  usuarios: '/equipe'
};

export function pathToTab(pathname?: string): AppTab {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/mural') return 'mural';
  if (clean === '/servicos') return 'servicos';
  if (clean === '/cursos') return 'cursos';
  if (clean === '/meus-negocios') return 'meus';
  if (clean === '/meu-perfil') return 'perfil';
  if (clean === '/moderacao') return 'moderacao';
  if (clean === '/equipe') return 'usuarios';
  return 'mural';
}
