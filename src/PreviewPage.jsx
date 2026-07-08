import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import CanvasViewer from './CanvasViewer.jsx';
import { EDITOR_PATH } from './editorRoute.js';
import {
  hydrateProject,
  loadWorkspace,
  loadWorkspaceFromFirestore
} from './persistenceService';

export default function PreviewPage() {
  const { projectId, workspaceId } = useParams();
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [groups, setGroups] = useState([]);
  const [images, setImages] = useState([]);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setNotFound(false);

      try {
        // Try hydrateProject first to get all project data
        const project = await hydrateProject(projectId);
        if (cancelled) return;

        if (project) {
          // Find the specific workspace
          const ws = (project.workspaces || []).find(w => w.id === workspaceId);
          if (ws) {
            setWorkspaceName(ws.name || 'Workspace');
            setNodes(ws.nodes || []);
            setEdges(ws.edges || []);
            setGroups(ws.groups || []);
            setImages(ws.images || []);
            setLoading(false);
            return;
          }
        }

        // Fall back to direct workspace load from localStorage
        const localWs = loadWorkspace(projectId, workspaceId);
        if (cancelled) return;

        if (localWs) {
          setWorkspaceName(localWs.name || 'Workspace');
          setNodes(localWs.nodes || []);
          setEdges(localWs.edges || []);
          setGroups(localWs.groups || []);
          setImages(localWs.images || []);
          setLoading(false);
          return;
        }

        // Fall back to Firestore direct workspace load
        const firestoreWs = await loadWorkspaceFromFirestore(projectId, workspaceId);
        if (cancelled) return;

        if (firestoreWs) {
          setWorkspaceName(firestoreWs.name || 'Workspace');
          setNodes(firestoreWs.nodes || []);
          setEdges(firestoreWs.edges || []);
          setGroups(firestoreWs.groups || []);
          setImages(firestoreWs.images || []);
          setLoading(false);
          return;
        }

        // Nothing found
        setNotFound(true);
        setLoading(false);
      } catch (err) {
        console.warn('[PreviewPage] Error loading workspace:', err);
        if (!cancelled) {
          setNotFound(true);
          setLoading(false);
        }
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, [projectId, workspaceId]);

  // Loading state
  if (loading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#1e2e1f]">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-400 border-t-transparent mb-4" />
        <p className="text-slate-300 text-sm">Loading workspace...</p>
      </div>
    );
  }

  // Not found state
  if (notFound) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#1e2e1f]">
        <div className="text-slate-400 text-lg font-semibold mb-2">Workspace not found</div>
        <p className="text-slate-500 text-sm mb-4">The workspace you are looking for does not exist or could not be loaded.</p>
        <Link
          to={EDITOR_PATH}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium bg-indigo-600 text-indigo-100 hover:bg-indigo-500 transition-colors"
        >
          Go to Editor
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Minimal header */}
      <header className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-700 shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold text-slate-200 truncate max-w-[300px]">
            {workspaceName}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-900/80 border border-amber-500/50 text-amber-200">
            Read Only
          </span>
          <Link
            to={EDITOR_PATH}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-600/80 border border-indigo-400/50 text-indigo-100 hover:bg-indigo-500/80 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit
          </Link>
        </div>
      </header>

      {/* Canvas viewer */}
      <CanvasViewer
        nodes={nodes}
        edges={edges}
        groups={groups}
        images={images}
      />
    </div>
  );
}
