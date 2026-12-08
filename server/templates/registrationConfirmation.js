function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
}

export function registrationConfirmation(receipt) {
  const rows = [
    ['Registration ID', receipt.registrationId], ['Ticket', receipt.ticketCategoryName],
    ['Date and time', receipt.schedule], ['Location', receipt.location],
    ['Organizer contact', receipt.contact], ['Event page', receipt.url],
  ]
  const greeting = `Hello ${receipt.fullName}, your registration for ${receipt.eventName} is confirmed.`
  return {
    subject: `EventHive registration confirmed · ${receipt.eventName.replace(/[\r\n]/g, ' ')}`,
    text: ['EventHive', greeting, ...rows.map(([key, value]) => key + ': ' + value)].join('\n\n'),
    html: `<main style="max-width:560px;margin:auto;font:16px/1.5 Arial,sans-serif;color:#292524"><strong>EventHive</strong><h1>Registration successful</h1><p>${escapeHtml(greeting)}</p><dl>${rows.map(([key, value]) => `<dt><strong>${key}</strong></dt><dd style="margin:0 0 12px;overflow-wrap:anywhere">${escapeHtml(value)}</dd>`).join('')}</dl></main>`,
  }
}
