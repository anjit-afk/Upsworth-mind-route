import { Routes, Route, Navigate } from 'react-router-dom'
import App from './App.jsx'
import PreviewPage from './PreviewPage.jsx'
import RootRedirect from './RootRedirect.jsx'
import { EDITOR_PATH } from './editorRoute.js'

export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/preview/:projectId/:workspaceId" element={<PreviewPage />} />
      <Route path={EDITOR_PATH} element={<App />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
