import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import './index.css'
import App from './App.jsx'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#6666ff', dark: '#4b4be6' },
    secondary: { main: '#eeeeff' },
    background: { default: '#f5f7f3', paper: '#ffffff' },
    text: { primary: '#202b26', secondary: '#738079' },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"DM Sans", "Avenir Next", Avenir, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
)
