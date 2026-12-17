import { FileText } from 'lucide-react';
import { t } from '@/i18n';
import type { ProjectRef } from '@/platform/host';

interface ProjectsSidebarProps {
  projects: ProjectRef[];
  currentFileName?: string;
  onOpen: (fileName: string) => void;
}

/** Список документов `.wireframeprompter/` workspace (только в VS Code webview). */
export function ProjectsSidebar({
  projects,
  currentFileName,
  onOpen,
}: ProjectsSidebarProps) {
  return (
    <aside className="projects-sidebar" aria-label={t('sidebar.documents')}>
      <strong className="projects-sidebar-title">
        {t('sidebar.documents')}
      </strong>
      {projects.length === 0 ? (
        <span className="projects-sidebar-empty">{t('sidebar.empty')}</span>
      ) : (
        <ul>
          {projects.map((project) => (
            <li key={project.fileName}>
              <button
                className={project.fileName === currentFileName ? 'active' : ''}
                title={project.fileName}
                onClick={() => onOpen(project.fileName)}
              >
                <FileText size={14} />
                <span>{project.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
