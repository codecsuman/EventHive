import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/db.js'
import { Event } from '../models/Event.js'
import { Organization } from '../models/Organization.js'
import { Registration } from '../models/Registration.js'
import { defaultFormFields } from '../utils/eventDefaults.js'
import { DEFAULT_THEME } from '../utils/themeDefaults.js'

const ORGANIZATION = {
  name: 'EventHive Demo Organization',
  email: 'demo@eventhive.test',
  phone: '9876543210',
  password: 'Demo1234',
  description: 'A sample organization that shows every completed EventHive feature.',
}

const SLUG = 'demo-techfest-2027'

function futureDate(days) {
  const now = new Date()
  return new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + days,
  ))
}

function demoFormFields() {
  return [
    ...defaultFormFields(),
    {
      label: 'Organization / College',
      key: 'organization',
      type: 'text',
      required: false,
      placeholder: 'Where are you from?',
      options: [],
      order: 3,
      isDefault: false,
    },
    {
      label: 'Role',
      key: 'role',
      type: 'dropdown',
      required: false,
      placeholder: '',
      options: ['Student', 'Professional', 'Speaker'],
      order: 4,
      isDefault: false,
    },
  ]
}

function demoSections() {
  return [
    {
      type: 'about',
      title: 'About the Event',
      content: {
        text: 'TechFest 2027 is a one-day community conference for people who build software. Expect practical talks, hands-on workshops and plenty of time to meet other developers.',
      },
      visible: true,
      order: 0,
    },
    {
      type: 'schedule',
      title: 'Event Schedule',
      content: {
        items: [
          { time: '09:00', title: 'Registration and breakfast', description: 'Pick up your badge and meet the community.' },
          { time: '10:00', title: 'Opening keynote', description: 'The next wave of practical AI tooling.' },
          { time: '12:00', title: 'Lunch and networking', description: 'Vegetarian and vegan options available.' },
          { time: '14:00', title: 'Hands-on workshops', description: 'Choose from three parallel workshop tracks.' },
          { time: '17:00', title: 'Closing notes', description: 'Prizes, photos and final announcements.' },
        ],
      },
      visible: true,
      order: 1,
    },
    {
      type: 'speakers',
      title: 'Speakers & Guests',
      content: {
        items: [
          { name: 'Aarav Mehta', role: 'Staff Engineer, Cloudline', bio: 'Builds resilient distributed systems and mentors new engineers.', photo: '' },
          { name: 'Sara Khan', role: 'Product Designer, Northstar', bio: 'Designs accessible products for large public platforms.', photo: '' },
        ],
      },
      visible: true,
      order: 2,
    },
    {
      type: 'sponsors',
      title: 'Sponsors',
      content: {
        items: [
          { name: 'Cloudline', logo: '', link: 'https://example.com/cloudline' },
          { name: 'Northstar Labs', logo: '', link: 'https://example.com/northstar' },
        ],
      },
      visible: true,
      order: 3,
    },
    {
      type: 'venue',
      title: 'Venue Details',
      content: {
        address: 'Convention Centre, 12 MG Road, Bengaluru 560001',
        mapLink: 'https://maps.google.com/?q=12+MG+Road+Bengaluru',
        notes: 'The venue is wheelchair accessible. Parking is available in the basement.',
      },
      visible: true,
      order: 4,
    },
    {
      type: 'faqs',
      title: 'FAQs',
      content: {
        items: [
          { question: 'Is registration free?', answer: 'Yes. Every ticket at EventHive is free.' },
          { question: 'Can I change my ticket?', answer: 'Contact the organizer and we will help you switch categories while seats are available.' },
          { question: 'Will food be provided?', answer: 'Lunch, snacks and drinks are included with every ticket.' },
        ],
      },
      visible: true,
      order: 5,
    },
    {
      type: 'contact',
      title: 'Contact Us',
      content: {
        email: 'hello@eventhive.test',
        phone: '9876543210',
        note: 'Email is the fastest way to reach the organizing team.',
      },
      visible: true,
      order: 6,
    },
  ]
}

async function upsertOrganization() {
  const password = await bcrypt.hash(ORGANIZATION.password, 10)
  return Organization.findOneAndUpdate(
    { email: ORGANIZATION.email },
    {
      $set: {
        ...ORGANIZATION,
        password,
        role: 'org',
        isActive: true,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  )
}

async function seed() {
  await connectDatabase()

  const org = await upsertOrganization()

  const previous = await Event.findOne({ slug: SLUG })
  if (previous) {
    await Registration.deleteMany({ event: previous._id })
    await Event.deleteOne({ _id: previous._id })
  }

  const eventDate = futureDate(60)
  const formFields = demoFormFields()
  const event = await Event.create({
    org: org._id,
    name: 'TechFest 2027',
    description: 'A one-day conference for developers, designers and students.',
    category: 'Conference',
    date: eventDate,
    startTime: '09:00',
    endTime: '17:00',
    mode: 'offline',
    venue: 'Convention Centre, 12 MG Road, Bengaluru',
    organizer: {
      name: ORGANIZATION.name,
      email: ORGANIZATION.email,
      phone: ORGANIZATION.phone,
    },
    contact: {
      email: 'hello@eventhive.test',
      phone: '9876543210',
    },
    status: 'published',
    slug: SLUG,
    registrationStart: futureDate(-7),
    registrationEnd: eventDate,
    maxRegistrations: 200,
    ticketCategories: [
      { name: 'General', description: 'Full access to talks and workshops.', quantity: 100, sold: 0, isActive: true },
      { name: 'Student Pass', description: 'Discounted student access.', quantity: 50, sold: 0, isActive: true },
      { name: 'VIP', description: 'Front-row seating and speaker dinner.', quantity: 20, sold: 0, isActive: true },
    ],
    formFields,
    pageContent: {
      heroHeading: 'TechFest 2027',
      heroSubheading: 'One day. Practical talks, hands-on workshops and a room full of builders.',
      highlights: ['Practical workshops', 'Free lunch', 'Meet the community'],
      ctaText: 'Reserve your seat',
    },
    sections: demoSections(),
    theme: {
      ...DEFAULT_THEME,
      primaryColor: '#B45309',
    },
  })

  const [general, student, vip] = event.ticketCategories
  const participants = [
    {
      registrationId: 'EH-DEMO-0001',
      fullName: 'Alex River',
      email: 'alex.river@example.com',
      phone: '9876500001',
      ticketCategory: general,
      answers: { full_name: 'Alex River', email: 'alex.river@example.com', phone: '9876500001', organization: 'Lakeview College', role: 'Student' },
    },
    {
      registrationId: 'EH-DEMO-0002',
      fullName: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      phone: '9876500002',
      ticketCategory: student,
      answers: { full_name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '9876500002', organization: 'Northstar Labs', role: 'Professional' },
    },
    {
      registrationId: 'EH-DEMO-0003',
      fullName: 'Sam Chen',
      email: 'sam.chen@example.com',
      phone: '9876500003',
      ticketCategory: vip,
      answers: { full_name: 'Sam Chen', email: 'sam.chen@example.com', phone: '9876500003', organization: 'Cloudline', role: 'Speaker' },
    },
  ]

  for (const participant of participants) {
    await Registration.create({
      event: event._id,
      org: org._id,
      registrationId: participant.registrationId,
      ticketCategoryId: participant.ticketCategory._id,
      ticketCategoryName: participant.ticketCategory.name,
      fullName: participant.fullName,
      email: participant.email,
      phone: participant.phone,
      answers: participant.answers,
      fieldSnapshot: formFields.map(({ key, label, type }) => ({ key, label, type })),
      emailStatus: 'sent',
    })
    participant.ticketCategory.sold += 1
  }

  await event.save()

  console.log('Demo data ready.')
  console.log(`Login email: ${ORGANIZATION.email}`)
  console.log('Login password: see the demo credentials in README.md.')
  console.log(`Public event: /event/${SLUG}`)
  console.log(`Participants seeded: ${participants.length}`)

  await mongoose.disconnect()
}

seed().catch(async (error) => {
  console.error('Seed failed:', error.message)
  await mongoose.disconnect().catch(() => {})
  process.exitCode = 1
})
