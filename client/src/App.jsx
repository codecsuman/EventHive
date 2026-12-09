import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import GuestRoute from './components/GuestRoute.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import EventOverview from './components/event/EventOverview.jsx'
import FormBuilderTab from './components/event/FormBuilderTab.jsx'
import ParticipantsTab from './components/event/ParticipantsTab.jsx'
import TicketsTab from './components/event/TicketsTab.jsx'
import PageBuilderTab from './components/page-builder/PageBuilderTab.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import CreateEvent from './pages/CreateEvent.jsx'
import Dashboard from './pages/Dashboard.jsx'
import EditEvent from './pages/EditEvent.jsx'
import EventManagement from './pages/EventManagement.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import MyEvents from './pages/MyEvents.jsx'
import PublicEvent from './pages/PublicEvent.jsx'
import RegistrationConfirmation from './pages/RegistrationConfirmation.jsx'
import Register from './pages/Register.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/status" element={<Home />} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/event/:slug" element={<PublicEvent />} />
          <Route path="/event/:slug/confirmation" element={<RegistrationConfirmation />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/events" element={<ProtectedRoute><MyEvents /></ProtectedRoute>} />
          <Route path="/events/new" element={<ProtectedRoute><CreateEvent /></ProtectedRoute>} />
          <Route path="/events/:id/edit" element={<ProtectedRoute><EditEvent /></ProtectedRoute>} />
          <Route path="/events/:id" element={<ProtectedRoute><EventManagement /></ProtectedRoute>}>
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<EventOverview />} />
            <Route path="tickets" element={<TicketsTab />} />
            <Route path="form" element={<FormBuilderTab />} />
            <Route path="page" element={<PageBuilderTab />} />
            <Route path="participants" element={<ParticipantsTab />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
