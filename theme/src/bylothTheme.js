// Famiglia di temi Byloth/Frangag: tutta la logica sta in ./byloth/ (token → override + CSS).
// La chiave "BylothTheme" (themes/index.js) resta quella di sempre: la preferenza salvata non si perde.
import { createBylothTheme } from './byloth/createTheme'

export default createBylothTheme({ mode: 'dark', accent: 'blue', neutral: 'ink', name: 'Byloth - Dark' })
