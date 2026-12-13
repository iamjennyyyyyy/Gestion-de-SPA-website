import { nombreCompleto, ci, telefono, email } from '../lib/validators'

export const clienteFields = [
  { name: 'nombre', label: 'Nombre completo', type: 'text', required: true, charset: 'letters', maxLength: 100, validate: nombreCompleto },
  { name: 'ci', label: 'CI (11 dígitos)', type: 'text', required: true, charset: 'digits', maxLength: 11, inputMode: 'numeric', validate: ci },
  { name: 'telefono', label: 'Teléfono', type: 'tel', charset: 'phone', maxLength: 15, inputMode: 'tel', validate: telefono(7, 15) },
  { name: 'email', label: 'Email', type: 'email', validate: email },
]