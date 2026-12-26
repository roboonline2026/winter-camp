import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import '../index.css'
import Promo from './Promo'

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><Suspense><Routes><Route path="/*" element={<Promo />} /></Routes></Suspense></BrowserRouter></StrictMode>)
