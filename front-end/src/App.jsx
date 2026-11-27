import Wordmark from './components/Wordmark.jsx'
import { useVisitPing } from './hooks/useVisitPing.js'

function App() {
  useVisitPing()
  return <Wordmark />
}

export default App
