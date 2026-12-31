import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './index.css'

const App = React.lazy(() => import('./App.jsx'))
const CommunityYearInReviewPage = React.lazy(() => import('./pages/YearInReview/CommunityYearInReviewPage.jsx'))
const PersonalYearInReviewPage = React.lazy(() => import('./pages/YearInReview/PersonalYearInReviewPage.jsx'))

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <React.Suspense fallback={<p role="status">Opening VirtualStreets…</p>}>
                <Routes>
                    <Route path="/" element={<App />} />
                    <Route path="/year-in-review/:year/me" element={<PersonalYearInReviewPage />} />
                    <Route path="/year-in-review/:year" element={<CommunityYearInReviewPage />} />
                </Routes>
            </React.Suspense>
        </BrowserRouter>
    </React.StrictMode>,
)
