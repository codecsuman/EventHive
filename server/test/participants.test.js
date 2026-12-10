import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { once } from 'node:events'
import express from 'express'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { Event } from '../models/Event.js'
import { Organization } from '../models/Organization.js'
import { Registration } from '../models/Registration.js'
import { authRouter } from '../routes/authRoutes.js'
import { eventRouter } from '../routes/eventRoutes.js'
import { errorHandler } from '../middleware/errorHandler.js'

let mongo, server, base, token, otherToken, event

const future = new Date(Date.now() + 30 * 86400000)

async function request(path, { method = 'GET', body, auth, responseType = 'json' } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) headers.Authorization = `Bearer ${auth}`
  const res = await fetch(base + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  let data
  if (responseType === 'text') data = await res.text()
  else if (responseType === 'bytes') data = new Uint8Array(await res.arrayBuffer())
  else data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.text()
  return { status: res.status, data, headers: res.headers }
}

async function registerOrg(name) {
  const response = await request('/auth/register', {
    method: 'POST',
    body: {
      name,
      email: `${name}@example.com`,
      password: 'Testing-1234',
      phone: '1234567890',
    },
  })
  assert.equal(response.status, 201)
  return response.data
}

before(async () => {
  mongo = await MongoMemoryServer.create()
  await mongoose.connect(mongo.getUri('eventhive_participants_test'))
  await Promise.all([Organization.init(), Event.init(), Registration.init()])

  const app = express()
  app.use(express.json())
  app.use('/auth', authRouter)
  app.use('/events', eventRouter)
  app.use(errorHandler)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`

  const owner = await registerOrg('owner')
  const other = await registerOrg('other')
  token = owner.token
  otherToken = other.token

  event = await Event.create({
    org: owner.org._id,
    name: 'Participant test event',
    description: 'Checks participants and CSV export.',
    category: 'Workshop',
    date: future,
    startTime: '10:00',
    endTime: '11:00',
    mode: 'offline',
    venue: 'Community hall',
    organizer: { name: 'Host' },
    contact: { email: 'host@example.com' },
    status: 'published',
    slug: 'participant-test',
    formFields: [
      { label: 'Full Name', key: 'full_name', type: 'text', required: true, order: 0, isDefault: true },
      { label: 'Email', key: 'email', type: 'email', required: true, order: 1, isDefault: true },
      { label: 'Phone', key: 'phone', type: 'phone', required: true, order: 2, isDefault: true },
      { label: 'College', key: 'college', type: 'text', required: false, order: 3 },
    ],
    ticketCategories: [
      { name: 'General', quantity: 5, sold: 2, isActive: true },
      { name: 'Student', quantity: 5, sold: 1, isActive: true },
    ],
  })

  const [general, student] = event.ticketCategories
  const snapshot = event.formFields.map(({ key, label, type }) => ({ key, label, type }))
  await Registration.create([
    {
      event: event._id,
      org: owner.org._id,
      registrationId: 'EH-TEST-0001',
      ticketCategoryId: general._id,
      ticketCategoryName: general.name,
      fullName: 'Alex River',
      email: 'alex@example.com',
      phone: '9876500001',
      answers: {
        full_name: 'Alex River',
        email: 'alex@example.com',
        phone: '9876500001',
        college: 'Lakeview, College',
      },
      fieldSnapshot: snapshot,
      emailStatus: 'sent',
    },
    {
      event: event._id,
      org: owner.org._id,
      registrationId: 'EH-TEST-0002',
      ticketCategoryId: general._id,
      ticketCategoryName: general.name,
      fullName: 'Priya Sharma',
      email: 'priya@example.com',
      phone: '9876500002',
      answers: {
        full_name: 'Priya Sharma',
        email: 'priya@example.com',
        phone: '9876500002',
        college: 'Northstar',
      },
      fieldSnapshot: snapshot,
      emailStatus: 'sent',
    },
    {
      event: event._id,
      org: owner.org._id,
      registrationId: 'EH-TEST-0003',
      ticketCategoryId: student._id,
      ticketCategoryName: student.name,
      fullName: 'Sam Chen',
      email: 'sam@example.com',
      phone: '9876500003',
      answers: {
        full_name: 'Sam Chen',
        email: 'sam@example.com',
        phone: '9876500003',
        college: 'Cloudline',
      },
      fieldSnapshot: snapshot,
      emailStatus: 'failed',
    },
  ])
})

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve))
  await mongoose.disconnect()
  await mongo?.stop()
})

test('stats show registration totals and per-category seats', async () => {
  const response = await request(`/events/${event._id}/stats`, { auth: token })
  assert.equal(response.status, 200)
  assert.equal(response.data.totalRegistrations, 3)
  assert.equal(response.data.totalSeats, 10)
  assert.equal(response.data.seatsRemaining, 7)
  assert.deepEqual(
    response.data.categories.map((category) => [category.name, category.sold, category.remaining]),
    [['General', 2, 3], ['Student', 1, 4]],
  )
})

test('participants can be searched, filtered, paginated and opened', async () => {
  const all = await request(`/events/${event._id}/participants`, { auth: token })
  assert.equal(all.status, 200)
  assert.equal(all.data.pagination.total, 3)

  const searched = await request(`/events/${event._id}/participants?search=priya`, { auth: token })
  assert.equal(searched.data.participants.length, 1)
  assert.equal(searched.data.participants[0].fullName, 'Priya Sharma')

  const byPhone = await request(`/events/${event._id}/participants?search=9876500003`, { auth: token })
  assert.equal(byPhone.data.participants[0].email, 'sam@example.com')

  const category = event.ticketCategories[1]._id.toString()
  const byCategory = await request(`/events/${event._id}/participants?ticketCategoryId=${category}`, { auth: token })
  assert.equal(byCategory.data.participants.length, 1)
  assert.equal(byCategory.data.participants[0].ticketCategoryName, 'Student')

  const page = await request(`/events/${event._id}/participants?page=2&limit=2`, { auth: token })
  assert.equal(page.data.participants.length, 1)
  assert.equal(page.data.pagination.pages, 2)

  const invalid = await request(`/events/${event._id}/participants?ticketCategoryId=nope`, { auth: token })
  assert.equal(invalid.status, 400)
})

test('CSV export includes fixed columns, extra answers and escaped values', async () => {
  const response = await request(`/events/${event._id}/participants/export`, {
    auth: token,
    responseType: 'bytes',
  })
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /text\/csv/)
  assert.match(response.headers.get('content-disposition'), /participant-test-participants\.csv/)
  assert.deepEqual(Array.from(response.data.subarray(0, 3)), [0xEF, 0xBB, 0xBF])

  const text = new TextDecoder().decode(response.data)
  assert.match(text, /Registration ID,Full name,Email,Phone,Ticket category,Registered at \(UTC\),Email status,College/)
  assert.match(text, /"Lakeview, College"/)
  assert.match(text, /EH-TEST-0003/)
})

test('page save validates and persists theme controls', async () => {
  const body = {
    pageContent: {
      heroHeading: 'Participant test event',
      heroSubheading: 'A theme check',
      highlights: ['One'],
      ctaText: 'Register',
    },
    sections: [
      {
        type: 'about',
        title: 'About the Event',
        content: { text: 'Some text for the About section.' },
        visible: true,
      },
    ],
    theme: {
      template: 'classic',
      primaryColor: '#B45309',
      fontFamily: 'Lora',
      pageMode: 'dark',
      buttonStyle: 'pill',
    },
  }

  const saved = await request(`/events/${event._id}/page`, {
    method: 'PUT',
    auth: token,
    body,
  })
  assert.equal(saved.status, 200)
  assert.equal(saved.data.theme.primaryColor, '#B45309')
  assert.equal(saved.data.theme.pageMode, 'dark')

  const loaded = await request(`/events/${event._id}/page`, { auth: token })
  assert.equal(loaded.status, 200)
  assert.equal(loaded.data.theme.fontFamily, 'Lora')

  const invalid = await request(`/events/${event._id}/page`, {
    method: 'PUT',
    auth: token,
    body: {
      ...body,
      theme: { ...body.theme, primaryColor: 'orange' },
    },
  })
  assert.equal(invalid.status, 422)
  assert.match(invalid.data.errors['theme.primaryColor'], /#RRGGBB/)
})

test('another organization cannot read or export participants', async () => {
  const stats = await request(`/events/${event._id}/stats`, { auth: otherToken })
  assert.equal(stats.status, 404)

  const list = await request(`/events/${event._id}/participants`, { auth: otherToken })
  assert.equal(list.status, 404)

  const csv = await request(`/events/${event._id}/participants/export`, { auth: otherToken })
  assert.equal(csv.status, 404)
})
