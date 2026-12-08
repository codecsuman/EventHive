import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { once } from 'node:events'
import express from 'express'
import mongoose from 'mongoose'
import nodemailer from 'nodemailer'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { Event } from '../models/Event.js'
import { Registration } from '../models/Registration.js'
import { Organization } from '../models/Organization.js'
import { publicRouter } from '../routes/publicRoutes.js'
import { authRouter } from '../routes/authRoutes.js'
import { eventRouter } from '../routes/eventRoutes.js'
import { dashboardRouter } from '../routes/dashboardRoutes.js'
import { errorHandler } from '../middleware/errorHandler.js'
import { defaultFormFields } from '../utils/eventDefaults.js'
import { validateAnswers } from '../validators/registration.js'

let replica, server, base, org, token, otherToken
const future = new Date(Date.now() + 30 * 86400000)
const createTransport = nodemailer.createTransport
let failMail = false
const messages = []

async function request(path, { method = 'GET', body, auth } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) headers.Authorization = 'Bearer ' + auth
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text()
  return { status: res.status, data }
}

before(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  await mongoose.connect(replica.getUri('eventhive_test'))
  await Promise.all([Registration.init(), Event.init(), Organization.init()])
  const app = express()
  app.use(express.json())
  app.use('/public', publicRouter)
  app.use('/auth', authRouter)
  app.use('/events', eventRouter)
  app.use('/dashboard', dashboardRouter)
  app.use((error, _req, _res, next) => {
    if (!error.status) console.error(error.name, error.message)
    next(error)
  })
  app.use(errorHandler)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port
  const stream = createTransport({ streamTransport: true, buffer: true })
  nodemailer.createTransport = () => ({
    async sendMail(mail) {
      if (failMail) throw new Error('Simulated SMTP failure')
      const result = await stream.sendMail(mail)
      messages.push(result.message.toString())
      return result
    },
  })
  for (const name of ['owner', 'visitor']) {
    const response = await request('/auth/register', { method: 'POST', body: { name, email: name+'@example.com', password: 'Testing-1234', phone: '1234567890' } })
    assert.equal(response.status, 201)
    if (name === 'owner') { org = response.data.org; token = response.data.token }
    else otherToken = response.data.token
  }
})

after(async () => {
  nodemailer.createTransport = createTransport
  if (server) await new Promise(resolve => server.close(resolve))
  await mongoose.disconnect()
  await replica?.stop()
})

async function fixture(slug, extra = {}) {
  return Event.create({ slug, org: org._id, name: 'Community workshop', description: 'Registration test fixture',
    status: 'published', date: future, startTime: '10:00', endTime: '11:00', mode: 'offline', venue: 'Library',
    organizer: { name: 'Host' }, contact: { email: 'host@example.com' }, category: 'Workshop',
    formFields: defaultFormFields(), ticketCategories: [{ name: 'General', quantity: 3 }], ...extra })
}

function book(event, email, extra = {}) {
  return request('/public/events/' + event.slug + '/register', { method: 'POST', body: {
    ticketCategoryId: event.ticketCategories[0]._id, answers: { full_name: 'Alex River', phone: '1234567890', email }, ...extra } })
}

test('all field types, optional answers and field-specific errors', () => {
  const types = ['text','textarea','email','phone','number','dropdown','radio','checkbox','date']
  const fields = types.map(type => ({ key:type, type, required:true, options:['A','B'] }))
  const input = {text:'Alex',textarea:'Note',email:'A@EXAMPLE.COM',phone:'0123456789',number:'0',dropdown:'A',radio:'B',checkbox:['B'],date:'2028-02-29'}
  const valid = validateAnswers(fields, input)
  assert.equal(valid.number, 0)
  assert.equal(valid.email, 'a@example.com')
  for (const [key,value] of Object.entries({text:[],textarea:{},email:'oops',phone:'abc',number:'Infinity',dropdown:'missing',radio:'missing',checkbox:['x'],date:'2027-02-29'})) {
    assert.throws(() => validateAnswers(fields,{...input,[key]:value}), e => !!e.fieldErrors?.[key])
  }
  assert.equal(Object.keys(validateAnswers([{key:'notes',type:'textarea'}],{})).length,0)
  assert.throws(() => validateAnswers(fields,{}), e => !!e.fieldErrors?.text)
  assert.throws(() => validateAnswers(fields,{...input,unexpected:1}), /form has changed/)
})

test('registration commits before mail, case-insensitive duplicate, email failure, counts and sold seats', async () => {
  const event = await fixture('registration')
  const first = await book(event, 'ALEX@example.com')
  assert.equal(first.status, 201)
  assert.match(first.data.registrationId,/^EH-\d{4}-[A-F0-9]+$/)
  assert.equal(first.data.emailStatus,'sent')
  assert(messages.at(-1).includes('text/html') && messages.at(-1).includes('text/plain'))
  assert.equal((await book(event,'alex@example.com')).status,409)
  failMail = true
  let second
  try { second = await book(event,'second@example.com') } finally { failMail = false }
  assert.equal(second.status,201)
  assert.equal(second.data.emailStatus,'failed')
  const saved = await Registration.findOne({event:event._id,email:'second@example.com'})
  assert.equal(saved.emailStatus,'failed')
  assert.equal(saved.fieldSnapshot.length,3)
  assert.equal((await request('/public/events/registration')).data.registration.remainingSeats,1)
  assert.equal((await request('/dashboard',{auth:token})).data.totalRegistrations,2)
})

test('only one concurrent visitor wins the last event-wide seat, stale editor cannot overwrite sale', async () => {
  const event = await fixture('last-seat',{maxRegistrations:1})
  const results = await Promise.all(Array.from({length:5}, (_,i)=>book(event,'r'+i+'@example.com')))
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409,409,409,409])
  assert.equal(await Registration.countDocuments({event:event._id}),1)
  assert.equal((await Event.findById(event._id)).ticketCategories[0].sold,1)
  event.ticketCategories[0].quantity = 10
  await assert.rejects(event.save(),{name:'VersionError'})
})

test('booking enforces visibility, date windows, category ownership, capacity and server-controlled fields',async () => {
  const event = await fixture('booking-rules')
  const patch = fields => Event.updateOne({_id:event._id},{$set:fields})
  for (const [fields,status] of [
    [{status:'draft'},404], [{status:'closed'},409], [{status:'published',registrationStart:future},409],
    [{registrationStart:null,registrationEnd:new Date(0)},409], [{registrationEnd:null,'ticketCategories.0.isActive':false},409],
    [{'ticketCategories.0.isActive':true,'ticketCategories.0.sold':3},409],
  ]) {
    await patch(fields)
    assert.equal((await book(event,'rules@example.com')).status,status)
  }
  for (const extra of [{ticketCategoryId:'bad'},{ticketCategoryId:new mongoose.Types.ObjectId()},{org:org._id},{answers:{}}]) {
    assert.equal((await book(event,'rules@example.com',extra)).status,400)
  }
})
