import express, {  Express, Request, Response } from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors';
import path from 'path'
import mailController from './mailer/controllers/email'
import authController from './auth/controllers/auth'
import factsController from './portfolio/controllers/fact'
import announcementsController from './amphead/controllers/announcements'
import artworksController from './eskart/controllers/artwork'
import seriesController from './eskart/controllers/series'
import ventrellaController from './ventrella/controllers/main'
import memeController from './nerdmeme/controllers/meme'
import trekDexController from './trekdex/controllers/main'
import homeTheaterController from './household/controllers/home-theater'

export const app: Express = express()

// On Heroku every request comes through one router hop; trusting it makes
// req.ip the real client IP (needed for per-IP rate limiting on /login).
if(process.env.NODE_ENV === 'production') app.set('trust proxy', 1)

app.use(express.json())
app.use(cookieParser())
app.use(cors({
  origin: true,
  credentials: true
}))
app.use(express.static('public'));

app.set('views', [path.join(__dirname, 'views/'), path.join(__dirname, 'views/trekdex/')]);
app.set('view engine', 'pug');

app.get('/', (req: Request, res: Response) => {
  res.send('WELCOME TO THE JM-DEV MEGA-API!')
})

// mega API for J.M.Dev
app.use('/api/v1/mail', mailController)
app.use('/api/v1/auth', authController)

// portfolio site
app.use('/api/v1/facts', factsController)

// amphead
app.use('/api/v1/amphead/announcements', announcementsController)

// eskart
app.use('/api/v1/eskart/art-works', artworksController)
app.use('/api/v1/eskart/series', seriesController)

// ventrella
app.use('/api/v1/ventrella', ventrellaController)

// nerdmeme
app.use('/api/v1/nerdmeme/meme', memeController)

// trekdex
app.use('/api/v1/trekdex', trekDexController)

// home theater
app.use('/api/v1/home-theater', homeTheaterController)
