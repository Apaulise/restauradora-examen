import { Errors } from './components/Errors'
import { Exams } from './components/Exams'
import { History } from './components/History'
import { Home } from './components/Home'
import { Footer, Header, Page } from './components/Layout'
import { Result } from './components/Result'
import { Review } from './components/Review'
import { Runner } from './components/Runner'
import { useRoute } from './lib/router'

export default function App() {
  const route = useRoute()
  return (
    <div className="shell">
      <Header route={route} />
      <Page wide={route.name === 'home'}>
        {route.name === 'home' && <Home />}
        {route.name === 'examenes' && <Exams />}
        {route.name === 'historial' && <History />}
        {route.name === 'errores' && <Errors />}
        {route.name === 'examen' && <Runner key={route.id} attemptId={route.id} />}
        {route.name === 'resultado' && <Result attemptId={route.id} />}
        {route.name === 'revision' && <Review attemptId={route.id} />}
      </Page>
      <Footer />
    </div>
  )
}
