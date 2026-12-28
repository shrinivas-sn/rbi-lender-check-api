import Credit from './components/Credit';
import RelatedApis from './components/RelatedApis';
import { Route, Routes } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import AboutPage from './pages/AboutPage';
import DocsPage from './pages/DocsPage';
import GuideDetailPage from './pages/GuideDetailPage';
import GuidesPage from './pages/GuidesPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import PlaygroundPage from './pages/PlaygroundPage';
import StatusPage from './pages/StatusPage';

export default function App({ origin }) {
  return (
    <div className="shell">
      <Header />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage origin={origin} />} />
          <Route path="/docs" element={<DocsPage origin={origin} />} />
          <Route path="/playground" element={<PlaygroundPage origin={origin} />} />
          <Route path="/guides" element={<GuidesPage />} />
          <Route path="/guides/:slug" element={<GuideDetailPage origin={origin} />} />
          <Route path="/status" element={<StatusPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Credit />
      <RelatedApis />
      <Footer />
    </div>
  );
}
