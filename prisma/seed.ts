import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Platform admin
  const adminHash = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@crm.local' },
    update: {},
    create: {
      email: 'admin@crm.local',
      passwordHash: adminHash,
      name: 'Platform Admin',
      role: 'platform_admin',
    },
  })
  console.log('Created platform admin:', admin.email)

  // Business 1 — salon
  const salon = await prisma.business.upsert({
    where: { id: 'biz-salon-001' },
    update: {},
    create: {
      id: 'biz-salon-001',
      name: 'Glamour Studio',
      type: 'salon',
      phone: '555-100-0001',
      email: 'hello@glamourstudio.com',
      address: '123 Main St',
      city: 'Austin',
      state: 'TX',
      zip: '78701',
      commissionRate: 0.12,
    },
  })

  const salonLocation = await prisma.location.upsert({
    where: { id: 'loc-salon-001' },
    update: {},
    create: {
      id: 'loc-salon-001',
      businessId: salon.id,
      name: 'Downtown',
      address: '123 Main St, Austin TX 78701',
      phone: '555-100-0001',
      isPrimary: true,
    },
  })

  const salonStaff1 = await prisma.staff.upsert({
    where: { id: 'staff-salon-001' },
    update: {},
    create: {
      id: 'staff-salon-001',
      businessId: salon.id,
      locationId: salonLocation.id,
      firstName: 'Maria',
      lastName: 'Garcia',
      role: 'stylist',
      email: 'maria@glamourstudio.com',
      phone: '555-100-0010',
    },
  })

  const salonService1 = await prisma.service.upsert({
    where: { id: 'svc-salon-001' },
    update: {},
    create: {
      id: 'svc-salon-001',
      businessId: salon.id,
      name: 'Haircut & Style',
      category: 'Hair',
      price: 65.00,
      durationMins: 60,
    },
  })

  const salonService2 = await prisma.service.upsert({
    where: { id: 'svc-salon-002' },
    update: {},
    create: {
      id: 'svc-salon-002',
      businessId: salon.id,
      name: 'Color Treatment',
      category: 'Hair',
      price: 120.00,
      durationMins: 90,
    },
  })

  // Customers for salon
  const cust1 = await prisma.customer.upsert({
    where: { id: 'cust-001' },
    update: {},
    create: {
      id: 'cust-001',
      businessId: salon.id,
      firstName: 'Jessica',
      lastName: 'Williams',
      email: 'jessica@email.com',
      phone: '555-200-0001',
      lastVisit: new Date('2025-05-10'),
    },
  })

  const cust2 = await prisma.customer.upsert({
    where: { id: 'cust-002' },
    update: {},
    create: {
      id: 'cust-002',
      businessId: salon.id,
      firstName: 'Amanda',
      lastName: 'Chen',
      email: 'amanda@email.com',
      phone: '555-200-0002',
      lastVisit: new Date('2025-05-18'),
    },
  })

  const cust3 = await prisma.customer.upsert({
    where: { id: 'cust-003' },
    update: {},
    create: {
      id: 'cust-003',
      businessId: salon.id,
      firstName: 'Rachel',
      lastName: 'Torres',
      email: 'rachel@email.com',
      phone: '555-200-0003',
      lastVisit: new Date('2025-04-22'),
    },
  })

  // Appointments for salon
  const appt1 = await prisma.appointment.upsert({
    where: { id: 'appt-001' },
    update: {},
    create: {
      id: 'appt-001',
      businessId: salon.id,
      locationId: salonLocation.id,
      customerId: cust1.id,
      staffId: salonStaff1.id,
      startTime: new Date('2025-05-24T10:00:00'),
      endTime: new Date('2025-05-24T11:00:00'),
      status: 'confirmed',
    },
  })

  await prisma.appointmentService.upsert({
    where: { appointmentId_serviceId: { appointmentId: appt1.id, serviceId: salonService1.id } },
    update: {},
    create: {
      appointmentId: appt1.id,
      serviceId: salonService1.id,
      priceCharged: 65.00,
    },
  })

  const appt2 = await prisma.appointment.upsert({
    where: { id: 'appt-002' },
    update: {},
    create: {
      id: 'appt-002',
      businessId: salon.id,
      locationId: salonLocation.id,
      customerId: cust2.id,
      staffId: salonStaff1.id,
      startTime: new Date('2025-05-15T14:00:00'),
      endTime: new Date('2025-05-15T15:30:00'),
      status: 'completed',
    },
  })

  await prisma.appointmentService.upsert({
    where: { appointmentId_serviceId: { appointmentId: appt2.id, serviceId: salonService2.id } },
    update: {},
    create: {
      appointmentId: appt2.id,
      serviceId: salonService2.id,
      priceCharged: 120.00,
    },
  })

  // Payments for salon
  await prisma.payment.upsert({
    where: { id: 'pay-001' },
    update: {},
    create: {
      id: 'pay-001',
      businessId: salon.id,
      customerId: cust2.id,
      appointmentId: appt2.id,
      amount: 120.00,
      method: 'card',
      status: 'completed',
      paidAt: new Date('2025-05-15'),
    },
  })

  await prisma.payment.upsert({
    where: { id: 'pay-002' },
    update: {},
    create: {
      id: 'pay-002',
      businessId: salon.id,
      customerId: cust3.id,
      amount: 65.00,
      method: 'cash',
      status: 'completed',
      paidAt: new Date('2025-04-22'),
    },
  })

  await prisma.payment.upsert({
    where: { id: 'pay-003' },
    update: {},
    create: {
      id: 'pay-003',
      businessId: salon.id,
      customerId: cust1.id,
      amount: 65.00,
      method: 'card',
      status: 'completed',
      paidAt: new Date('2025-04-10'),
    },
  })

  // Loyalty for salon customers
  await prisma.loyaltyAccount.upsert({
    where: { customerId: cust1.id },
    update: {},
    create: {
      businessId: salon.id,
      customerId: cust1.id,
      pointsBalance: 130,
      pointsLifetime: 130,
      tier: 'silver',
    },
  })

  await prisma.loyaltyAccount.upsert({
    where: { customerId: cust2.id },
    update: {},
    create: {
      businessId: salon.id,
      customerId: cust2.id,
      pointsBalance: 240,
      pointsLifetime: 360,
      tier: 'gold',
    },
  })

  // Business 2 — restaurant
  const restaurant = await prisma.business.upsert({
    where: { id: 'biz-rest-001' },
    update: {},
    create: {
      id: 'biz-rest-001',
      name: 'The Corner Bistro',
      type: 'restaurant',
      phone: '555-300-0001',
      email: 'orders@cornerbistro.com',
      address: '456 Oak Ave',
      city: 'Austin',
      state: 'TX',
      zip: '78702',
      commissionRate: 0.08,
    },
  })

  const restLocation = await prisma.location.upsert({
    where: { id: 'loc-rest-001' },
    update: {},
    create: {
      id: 'loc-rest-001',
      businessId: restaurant.id,
      name: 'Main',
      address: '456 Oak Ave, Austin TX 78702',
      phone: '555-300-0001',
      isPrimary: true,
    },
  })

  const restStaff1 = await prisma.staff.upsert({
    where: { id: 'staff-rest-001' },
    update: {},
    create: {
      id: 'staff-rest-001',
      businessId: restaurant.id,
      locationId: restLocation.id,
      firstName: 'Carlos',
      lastName: 'Reyes',
      role: 'server',
      email: 'carlos@cornerbistro.com',
    },
  })

  const product1 = await prisma.product.upsert({
    where: { id: 'prod-rest-001' },
    update: {},
    create: {
      id: 'prod-rest-001',
      businessId: restaurant.id,
      name: 'Grilled Salmon',
      category: 'Entrees',
      sku: 'ENT-001',
      price: 24.00,
      trackInventory: false,
    },
  })

  const product2 = await prisma.product.upsert({
    where: { id: 'prod-rest-002' },
    update: {},
    create: {
      id: 'prod-rest-002',
      businessId: restaurant.id,
      name: 'Caesar Salad',
      category: 'Starters',
      sku: 'STR-001',
      price: 12.00,
      trackInventory: false,
    },
  })

  const restCust1 = await prisma.customer.upsert({
    where: { id: 'cust-004' },
    update: {},
    create: {
      id: 'cust-004',
      businessId: restaurant.id,
      firstName: 'Michael',
      lastName: 'Johnson',
      email: 'mjohnson@email.com',
      phone: '555-400-0001',
      lastVisit: new Date('2025-05-20'),
    },
  })

  const restCust2 = await prisma.customer.upsert({
    where: { id: 'cust-005' },
    update: {},
    create: {
      id: 'cust-005',
      businessId: restaurant.id,
      firstName: 'Sarah',
      lastName: 'Park',
      email: 'sarah@email.com',
      phone: '555-400-0002',
      lastVisit: new Date('2025-05-19'),
    },
  })

  const order1 = await prisma.order.upsert({
    where: { id: 'ord-001' },
    update: {},
    create: {
      id: 'ord-001',
      businessId: restaurant.id,
      locationId: restLocation.id,
      customerId: restCust1.id,
      staffId: restStaff1.id,
      orderNumber: 'ORD-0001',
      status: 'completed',
      type: 'in_store',
      subtotal: 36.00,
      tax: 2.97,
      tip: 7.00,
      total: 45.97,
      orderedAt: new Date('2025-05-20'),
      fulfilledAt: new Date('2025-05-20'),
    },
  })

  await prisma.orderItem.upsert({
    where: { id: 'oi-001' },
    update: {},
    create: {
      id: 'oi-001',
      orderId: order1.id,
      productId: product1.id,
      nameSnapshot: 'Grilled Salmon',
      qty: 1,
      unitPrice: 24.00,
      lineTotal: 24.00,
    },
  })

  await prisma.orderItem.upsert({
    where: { id: 'oi-002' },
    update: {},
    create: {
      id: 'oi-002',
      orderId: order1.id,
      productId: product2.id,
      nameSnapshot: 'Caesar Salad',
      qty: 1,
      unitPrice: 12.00,
      lineTotal: 12.00,
    },
  })

  await prisma.payment.upsert({
    where: { id: 'pay-004' },
    update: {},
    create: {
      id: 'pay-004',
      businessId: restaurant.id,
      customerId: restCust1.id,
      orderId: order1.id,
      amount: 45.97,
      method: 'card',
      status: 'completed',
      paidAt: new Date('2025-05-20'),
    },
  })

  await prisma.payment.upsert({
    where: { id: 'pay-005' },
    update: {},
    create: {
      id: 'pay-005',
      businessId: restaurant.id,
      customerId: restCust2.id,
      amount: 38.50,
      method: 'card',
      status: 'completed',
      paidAt: new Date('2025-05-19'),
    },
  })

  // Campaign for salon
  const campaign = await prisma.campaign.upsert({
    where: { id: 'camp-001' },
    update: {},
    create: {
      id: 'camp-001',
      businessId: salon.id,
      name: 'Summer Refresh Promo',
      channel: 'email',
      status: 'sent',
      messageBody: 'Get 20% off your next color treatment this summer! Book before June 30.',
      sentAt: new Date('2025-05-01'),
    },
  })

  await prisma.campaignRecipient.upsert({
    where: { campaignId_customerId: { campaignId: campaign.id, customerId: cust1.id } },
    update: {},
    create: {
      campaignId: campaign.id,
      customerId: cust1.id,
      status: 'sent',
      sentAt: new Date('2025-05-01'),
      openedAt: new Date('2025-05-01'),
    },
  })

  await prisma.campaignRecipient.upsert({
    where: { campaignId_customerId: { campaignId: campaign.id, customerId: cust2.id } },
    update: {},
    create: {
      campaignId: campaign.id,
      customerId: cust2.id,
      status: 'sent',
      sentAt: new Date('2025-05-01'),
      openedAt: new Date('2025-05-02'),
      clickedAt: new Date('2025-05-02'),
    },
  })

  // Business user account for salon
  const bizHash = await bcrypt.hash('salon123', 12)
  await prisma.user.upsert({
    where: { email: 'manager@glamourstudio.com' },
    update: {},
    create: {
      email: 'manager@glamourstudio.com',
      passwordHash: bizHash,
      name: 'Glamour Studio Manager',
      role: 'business_admin',
      businessId: salon.id,
    },
  })

  console.log('Seed complete!')
  console.log('')
  console.log('Login credentials:')
  console.log('  Platform Admin: admin@crm.local / admin123')
  console.log('  Business Admin: manager@glamourstudio.com / salon123')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
