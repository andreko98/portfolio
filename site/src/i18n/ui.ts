import type { Locale } from './routes.ts';

const pt = {
  'site.skipToContent': 'Pular para o conteúdo',
  'nav.label': 'Navegação principal',
  'nav.home': 'Início',
  'nav.projects': 'Projetos',
  'nav.switchLanguage': 'English',
  'nav.switchLanguageLabel': 'Read this page in English',
  'home.featured': 'Projetos em destaque',
  'home.allProjects': 'Ver todos os projetos',
  'home.about': 'Sobre',
  'home.experience': 'Experiência',
  'home.skills': 'Habilidades',
  'home.education': 'Formação',
  'home.certifications': 'Veja minhas certificações no LinkedIn',
  'home.languages': 'Idiomas',
  'home.downloadCv': 'Baixar CV (PDF)',
  'home.present': 'atual',
  'home.inProgress': 'em andamento',
  'projects.title': 'Projetos',
  'projects.description':
    'Jogos, dashboards e sistemas que rodam aqui mesmo, direto no navegador, sem login.',
  'projects.empty': 'Nenhum projeto nesta categoria ainda.',
  'filter.label': 'Filtrar por categoria',
  'filter.all': 'Todos',
  'category.game': 'Jogo',
  'category.dashboard': 'Dashboard',
  'category.system': 'Sistema',
  'status.wip': 'Em desenvolvimento',
  'project.stack': 'Tecnologias',
  'project.run': 'Executar projeto',
  'project.runHint': 'O projeto só é baixado quando você clica em executar.',
  'project.openNewTab': 'Abrir em nova aba',
  'project.fullscreen': 'Tela cheia',
  'project.back': 'Voltar para projetos',
  'project.source': 'Código-fonte',
  'project.demoTitle': 'Demonstração',
  'footer.builtWith': 'Site estático, sem rastreamento.',
} as const;

export type UiKey = keyof typeof pt;

const en: Record<UiKey, string> = {
  'site.skipToContent': 'Skip to content',
  'nav.label': 'Main navigation',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.switchLanguage': 'Português',
  'nav.switchLanguageLabel': 'Ler esta página em português',
  'home.featured': 'Featured projects',
  'home.allProjects': 'See all projects',
  'home.about': 'About',
  'home.experience': 'Experience',
  'home.skills': 'Skills',
  'home.education': 'Education',
  'home.certifications': 'See my certifications on LinkedIn',
  'home.languages': 'Languages',
  'home.downloadCv': 'Download résumé (PDF)',
  'home.present': 'Present',
  'home.inProgress': 'in progress',
  'projects.title': 'Projects',
  'projects.description':
    'Games, dashboards and systems that run right here in your browser, no sign-in required.',
  'projects.empty': 'No projects in this category yet.',
  'filter.label': 'Filter by category',
  'filter.all': 'All',
  'category.game': 'Game',
  'category.dashboard': 'Dashboard',
  'category.system': 'System',
  'status.wip': 'Work in progress',
  'project.stack': 'Tech stack',
  'project.run': 'Run project',
  'project.runHint': 'The project is only downloaded when you click run.',
  'project.openNewTab': 'Open in a new tab',
  'project.fullscreen': 'Full screen',
  'project.back': 'Back to projects',
  'project.source': 'Source code',
  'project.demoTitle': 'Demo',
  'footer.builtWith': 'Static site, no tracking.',
};

const dictionaries: Record<Locale, Record<UiKey, string>> = { pt, en };

export function useTranslations(locale: Locale) {
  return (key: UiKey): string => dictionaries[locale][key];
}
