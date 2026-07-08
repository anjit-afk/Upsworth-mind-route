import { Routes, Route } from 'react-router-dom'
import App from './App.jsx'
import PreviewPage from './PreviewPage.jsx'

export default function Router() {
  return (
    <Routes>
      <Route path="/preview/:projectId/:workspaceId" element={<PreviewPage />} />
      <Route path="*" element={<App />} />
    </Routes>
  )
}
