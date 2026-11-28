import { FolderX } from "lucide-react-native";

import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useProjectsQuery } from "@/queries";

/**
 * True when a supervisor-role user (Supervisor / Site Manager / Project
 * Manager) is on no project: the server then returns empty lists everywhere,
 * so screens should say why instead of looking empty. False while loading or
 * on error (don't guess).
 */
export function useHasNoProjects() {
  const { user } = useAuth();
  const isScoped = user?.role === "supervisor";
  const projectsQuery = useProjectsQuery();
  return isScoped && projectsQuery.isSuccess && (projectsQuery.data ?? []).length === 0;
}

export const NO_PROJECTS_TITLE = "You're not added to any project yet.";
export const NO_PROJECTS_DESCRIPTION = "Ask your admin to add you to a project.";

export function NoProjectsState({ compact, fill }: { compact?: boolean; fill?: boolean }) {
  const { colors } = useTheme();
  return (
    <EmptyState
      compact={compact}
      fill={fill}
      title={NO_PROJECTS_TITLE}
      description={NO_PROJECTS_DESCRIPTION}
      icon={<FolderX size={22} color={colors.primary} />}
    />
  );
}
