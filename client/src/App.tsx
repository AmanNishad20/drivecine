import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { Toaster } from 'sonner';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { VideoGridSkeleton } from './components/Skeleton';

const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const Category = lazy(() => import('./pages/Category').then((m) => ({ default: m.Category })));
const VideoPlayer = lazy(() =>
  import('./pages/VideoPlayer').then((m) => ({ default: m.VideoPlayer }))
);
const SearchPage = lazy(() => import('./pages/Search').then((m) => ({ default: m.SearchPage })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

function PageFallback() {
  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-6">
      <VideoGridSkeleton count={8} />
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname + location.search}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <Suspense fallback={<PageFallback />}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/category/:folderId" element={<Category />} />
            <Route path="/watch/:fileId" element={<VideoPlayer />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopNav />
        <main className="flex-1">
          <AnimatedRoutes />
        </main>
      </div>
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#1C1C28',
            border: '1px solid rgba(255,255,255,0.06)',
            color: '#F0EFFF',
          },
        }}
      />
    </div>
  );
}
