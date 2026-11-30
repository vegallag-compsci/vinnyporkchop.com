import Header from './components/Header.jsx'
import Wordmark from './components/Wordmark.jsx'
import { useVisitPing } from './hooks/useVisitPing.js'

function App() {
  useVisitPing()
  return (
    <>
      <Header />
      <Wordmark />
    </>
  )
}

export default App
