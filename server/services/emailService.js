import nodemailer from 'nodemailer'
import { env } from '../config/env.js'
import { registrationConfirmation } from '../templates/registrationConfirmation.js'

export async function sendConfirmation(email, receipt) {
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
  })
  await transport.sendMail({ from: env.EMAIL_FROM, to: [{ address: email }], ...registrationConfirmation(receipt) })
}
