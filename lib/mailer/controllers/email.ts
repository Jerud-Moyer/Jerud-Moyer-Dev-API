import { Request, Response, Router } from 'express'
import nodemailer from 'nodemailer'
import { mailLimiter } from '../middleware/rate-limit'
import { findMailClient } from '../utils/clients'

// One plain address: no spaces, commas or brackets that could smuggle in more.
const EMAIL = /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_USER_PASSWORD
  }
})

const cleanText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : ''

const emailRouter = Router()
  .post('/', mailLimiter, async(req: Request, res: Response) => {
    const clientName = req.body.clientName
    const client = findMailClient(clientName, req.get('origin'))

    if(!client) {
      console.warn('MAIL REJECTED: unknown client or origin', {
        clientName: String(clientName).slice(0, 100),
        origin: req.get('origin')
      })
      res.status(403).json({ error: 'Unknown client' })
      return
    }

    const name = cleanText(req.body.name)
    const senderEmail = cleanText(req.body.senderEmail)
    const message = cleanText(req.body.message)
    const flag = cleanText(req.body.flag)

    if(!name || !senderEmail || !message) {
      res.status(400).json({ error: 'Missing name, sender-email or message' })
      return
    }

    if(!EMAIL.test(senderEmail) || senderEmail.length > 254) {
      res.status(400).json({ error: 'Invalid sender-email' })
      return
    }

    if(name.length > 100 || message.length > 5000 || flag.length > 200) {
      res.status(400).json({ error: 'Message is too long' })
      return
    }

    try {
      await transporter.sendMail({
        subject: `${name} has sent you a message from the ${clientName} contact form`,
        from: process.env.EMAIL_USER,
        replyTo: senderEmail,
        to: client.to,
        text: `name: ${name} \nemail: ${senderEmail} \nmessage: ${message} \n${flag}`
      })
      res.json({ status: 'success' })
    } catch(err) {
      console.error(err)
      res.status(502).json({ error: 'Message could not be sent' })
    }
  })

export default emailRouter
