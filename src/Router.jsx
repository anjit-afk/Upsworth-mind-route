import { Routes, Route } from 'react-router-dom'
import App from './App.jsx'

export default function Router() {
  return (
    <Routes>
      <Route path="*" element={<App />} />
    </Routes>
  )
}
