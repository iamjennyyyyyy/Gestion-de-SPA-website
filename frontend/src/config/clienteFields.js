import { nombreCompleto, ci, telefono, email } from '../lib/validators'

export const clienteFields = [
  { name: 'nombre', label: 'Nombre completo', type: 'text', required: true, validate: nombreCompleto },
  { name: 'ci', label: 'CI (11 dígitos)', type: 'text', required: true, validate: ci , maxLength: 11, inputMode: 'numeric'},
  { name: 'telefono', label: 'Teléfono', type: 'tel', validate: telefono(7, 15) },
  { name: 'email', label: 'Email', type: 'email', validate: email },
]