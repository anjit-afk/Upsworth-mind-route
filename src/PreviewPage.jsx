import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import CanvasViewer from './CanvasViewer.jsx';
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
        <p className="text-slate-500 text-sm">The workspace you are looking for does not exist or could not be loaded.</p>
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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-900/80 border border-amber-500/50 text-amber-200">
          Read Only
        </span>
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
