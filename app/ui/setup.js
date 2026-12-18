const form = document.getElementById('form')
const error = document.getElementById('error')
const button = form.querySelector('button')

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  error.textContent = ''
  button.disabled = true
  button.textContent = 'Controllo…'
  try {
    await window.__TAURI_INTERNALS__.invoke('save_server', { address: form.address.value })
  } catch (message) {
    error.textContent = String(message)
    button.disabled = false
    button.textContent = 'Apri'
    form.address.focus()
  }
})
