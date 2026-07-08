import React from 'react';
import { Navigate } from 'react-router-dom';
import { loadMeta, loadProjectMeta } from './persistenceService';
import { EDITOR_PATH } from './editorRoute';

/**
 * RootRedirect - redirects from "/" to the appropriate page:
 * - If user data exists: redirect to /preview/{defaultProjectId}/{activeWorkspaceId}
 * - If no data exists (first-time user): redirect to the editor route
 */
export default function RootRedirect() {
  const meta = loadMeta();

  if (meta && meta.defaultProjectId) {
    const projectMeta = loadProjectMeta(meta.defaultProjectId);
    if (projectMeta && projectMeta.activeTab) {
      return <Navigate to={`/preview/${meta.defaultProjectId}/${projectMeta.activeTab}`} replace />;
    }
    // Project exists but no active tab - check workspaceIds
    if (projectMeta && projectMeta.workspaceIds && projectMeta.workspaceIds.length > 0) {
      return <Navigate to={`/preview/${meta.defaultProjectId}/${projectMeta.workspaceIds[0]}`} replace />;
    }
  }

  // No data found - first-time user, send to editor
  return <Navigate to={EDITOR_PATH} replace />;
}
