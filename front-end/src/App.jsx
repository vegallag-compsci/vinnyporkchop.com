import FryStage from './components/FryStage.jsx'
import { useVisitPing } from './hooks/useVisitPing.js'

function App() {
  useVisitPing()
  return <FryStage />
}

export default App
