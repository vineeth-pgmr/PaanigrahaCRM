import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import './index.css'
import App from './App.jsx'

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1dc7ea', dark: '#149fbd', light: '#e5f8fc', contrastText: '#ffffff' },
    secondary: { main: '#f1f3f5', dark: '#e5e7e9', contrastText: '#555555' },
    success: { main: '#87cb16' },
    warning: { main: '#ff9500' },
    error: { main: '#fb404b' },
    background: { default: '#f5f5f2', paper: '#ffffff' },
    text: { primary: '#252422', secondary: '#8b8b8b' },
    divider: '#e5e5e5',
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: '"DM Sans", "Avenir Next", Avenir, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 4 },
        containedPrimary: {
          boxShadow: 'none',
          '&:hover': { boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)' },
        },
        outlinedPrimary: { borderColor: '#c9eaf1' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: { borderColor: '#e5e5e5' },
      },
    },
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
