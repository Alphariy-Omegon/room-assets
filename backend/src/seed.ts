import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from './generated/prisma/client.js'

const equipmentData = [
  ['projector', 'Проектор'],
  ['microphone', 'Микрофон'],
  ['wifi', 'Wi-Fi'],
  ['computers', 'Компьютеры'],
  ['board', 'Маркерная доска'],
  ['screen', 'Проекционный экран'],
  ['tv', 'Телевизор'],
  ['interactive', 'Интерактивная доска'],
  ['printer', 'Принтер'],
  ['camera', 'Веб-камера'],
  ['speakers', 'Акустическая система'],
  ['air', 'Кондиционер'],
] as const

const rooms: Array<[
  string,
  string,
  number,
  string,
  Record<string, number>,
  boolean?,
]> = [
  [
    '101',
    'Лекционная аудитория',
    120,
    'Просторная аудитория для проведения лекций и презентаций.',
    { projector: 1, microphone: 2, wifi: 1, screen: 1, board: 1 },
  ],
  [
    '102',
    'Компьютерный класс',
    30,
    'Компьютерный класс для практических занятий по программированию.',
    { computers: 30, board: 1, projector: 1, wifi: 1, air: 1 },
  ],
  [
    '103',
    'Учебная аудитория',
    32,
    'Аудитория для проведения групповых и индивидуальных занятий.',
    { board: 1, tv: 1, wifi: 1 },
  ],
  [
    '104',
    'Лаборатория информатики',
    24,
    'Рабочие места для выполнения лабораторных работ.',
    { computers: 24, projector: 1, printer: 1, wifi: 1 },
  ],
  [
    '105',
    'Аудитория иностранных языков',
    20,
    'Аудитория для изучения иностранных языков.',
    { speakers: 2, tv: 1, board: 1, wifi: 1 },
  ],
  [
    '201',
    'Конференц-зал',
    50,
    'Зал для конференций, совещаний и публичных выступлений.',
    { projector: 1, microphone: 4, wifi: 1, camera: 1, speakers: 2 },
  ],
  [
    '202',
    'Семинарская',
    25,
    'Кабинет для семинаров и обсуждений.',
    { board: 1, projector: 1, wifi: 1 },
  ],
  [
    '203',
    'Переговорная',
    12,
    'Небольшая переговорная для встреч и консультаций.',
    { tv: 1, camera: 1, wifi: 1, air: 1 },
  ],
  [
    '204',
    'Мультимедийная аудитория',
    45,
    'Оснащена мультимедийным оборудованием.',
    { interactive: 1, speakers: 2, microphone: 1, wifi: 1 },
  ],
  [
    '205',
    'Проектная аудитория',
    28,
    'Пространство для совместной работы над проектами.',
    { board: 2, wifi: 1, tv: 1 },
  ],
  [
    '301',
    'Большая лекционная аудитория',
    180,
    'Зал для потоковых лекций и научных мероприятий.',
    { projector: 2, microphone: 3, screen: 2, speakers: 4, wifi: 1 },
  ],
  [
    '302',
    'Лаборатория баз данных',
    26,
    'Компьютерная лаборатория для занятий по базам данных.',
    { computers: 26, projector: 1, wifi: 1, board: 1 },
  ],
  [
    '303',
    'Класс программирования',
    32,
    'Аудитория для практических занятий по разработке ПО.',
    { computers: 32, interactive: 1, wifi: 1, air: 1 },
  ],
  [
    '304',
    'Кабинет математики',
    35,
    'Учебная аудитория для лекционных и практических занятий.',
    { board: 2, projector: 1 },
  ],
  [
    '305',
    'Лаборатория сетевых технологий',
    24,
    'Практические занятия по компьютерным сетям.',
    { computers: 24, board: 1, wifi: 1 },
    true,
  ],
  [
    '401',
    'Аудитория для вебинаров',
    18,
    'Оборудована для дистанционного обучения.',
    { camera: 2, microphone: 2, tv: 1, wifi: 1, speakers: 2 },
  ],
  [
    '402',
    'Аудитория информационных систем',
    40,
    'Учебное пространство для изучения информационных систем.',
    { projector: 1, board: 1, screen: 1, wifi: 1 },
  ],
  [
    '403',
    'Малая переговорная',
    8,
    'Помещение для небольших рабочих встреч.',
    { tv: 1, wifi: 1, board: 1 },
  ],
  [
    '404',
    'Лаборатория робототехники',
    20,
    'Лаборатория практических и исследовательских работ.',
    { computers: 20, interactive: 1, printer: 1 },
    true,
  ],
  [
    '405',
    'Коворкинг',
    36,
    'Открытое пространство для самостоятельной работы.',
    { wifi: 2, printer: 1, board: 3, air: 2 },
  ],
]

const titles = [
  'Лекция по информационным системам',
  'Практическая работа по программированию',
  'Семинар по проектированию баз данных',
  'Защита лабораторных работ',
  'Консультация по курсовому проекту',
  'Совещание кафедры',
  'Основы веб-разработки',
  'Проектирование пользовательских интерфейсов',
  'Практикум по компьютерным сетям',
  'Введение в TypeScript',
  'Обсуждение командного проекта',
  'Лекция по архитектуре программного обеспечения',
  'Подготовка к зачёту',
  'Занятие по системному анализу',
  'Работа с системами контроля версий',
]

export async function seedDatabase() {
  const prisma = new PrismaClient()

  try {
    const alreadySeeded = await prisma.user.findUnique({
      where: { email: 'admin@room.local' },
    })

    if (alreadySeeded) {
      console.log('Demo data already exists. No changes made.')
      return
    }

    const adminPassword = process.env.DEMO_ADMIN_PASSWORD
    const userPassword = process.env.DEMO_USER_PASSWORD

    if (!adminPassword || !userPassword) {
      throw new Error('Demo passwords are not configured')
    }

    if (adminPassword.length < 10 || userPassword.length < 10) {
      throw new Error('Demo passwords must contain at least 10 characters')
    }

    const [adminHash, userHash] = await Promise.all([
      bcrypt.hash(adminPassword, 12),
      bcrypt.hash(userPassword, 12),
    ])

    await prisma.$transaction(async tx => {
      const existing = await tx.user.findUnique({
        where: { email: 'admin@room.local' },
      })

      if (existing) return

      const admin = await tx.user.create({
        data: {
          email: 'admin@room.local',
          name: 'Александр Иванов',
          passwordHash: adminHash,
          role: 'ADMIN',
        },
      })

      const user = await tx.user.create({
        data: {
          email: 'user@room.local',
          name: 'Мария Петрова',
          passwordHash: userHash,
          role: 'USER',
        },
      })

      const equipmentIds = new Map<string, string>()

      for (const [key, label] of equipmentData) {
        const equipment = await tx.equipment.create({
          data: { key, label },
        })

        equipmentIds.set(key, equipment.id)
      }

      const availableRooms: Array<{
        id: string
        capacity: number
      }> = []

      for (const [
        code,
        name,
        capacity,
        description,
        equipment,
        maintenance = false,
      ] of rooms) {
        const created = await tx.room.create({
          data: {
            code,
            name,
            capacity,
            description,
            maintenance,
            equipment: {
              create: Object.entries(equipment).map(
                ([key, quantity]) => ({
                  equipmentId: equipmentIds.get(key)!,
                  quantity,
                }),
              ),
            },
          },
        })

        if (!maintenance) {
          availableRooms.push({
            id: created.id,
            capacity: created.capacity,
          })
        }
      }

      const now = new Date()
      now.setUTCSeconds(0, 0)

      // Four completed bookings.
      for (let i = 0; i < 4; i++) {
        const room = availableRooms[i]
        const startAt = new Date(
          now.getTime() - (i + 1) * 24 * 60 * 60 * 1000,
        )

        const endAt = new Date(
          startAt.getTime() + 90 * 60 * 1000,
        )

        await tx.booking.create({
          data: {
            title: titles[i],
            roomId: room.id,
            userId: i % 2 === 0 ? admin.id : user.id,
            startAt,
            endAt,
            participantsCount: Math.min(20, room.capacity),
          },
        })
      }

      // Three active bookings.
      for (let i = 0; i < 3; i++) {
        const room = availableRooms[i + 1]

        await tx.booking.create({
          data: {
            title: titles[i + 4],
            roomId: room.id,
            userId: i % 2 === 0 ? user.id : admin.id,
            startAt: new Date(
              now.getTime() - 30 * 60 * 1000,
            ),
            endAt: new Date(
              now.getTime() + 90 * 60 * 1000,
            ),
            participantsCount: Math.min(15, room.capacity),
          },
        })
      }

      // Twenty-three upcoming bookings.
      for (let i = 0; i < 23; i++) {
        const room = availableRooms[i % availableRooms.length]
        const startAt = new Date(now)

        startAt.setUTCDate(
          startAt.getUTCDate() + 1 + Math.floor(i / 4),
        )

        startAt.setUTCHours(6 + (i % 4) * 2, 0, 0, 0)

        const endAt = new Date(
          startAt.getTime() + 90 * 60 * 1000,
        )

        await tx.booking.create({
          data: {
            title: titles[(i + 7) % titles.length],
            roomId: room.id,
            userId: i % 2 === 0 ? user.id : admin.id,
            startAt,
            endAt,
            participantsCount: Math.min(
              8 + (i % 5) * 5,
              room.capacity,
            ),
            comment: i % 3 === 0
              ? 'Необходимо подготовить аудиторию к началу занятия.'
              : null,
          },
        })
      }
    }, {
      timeout: 30000,
    })

    console.log('Demo data successfully created:')
    console.log('Users: 2')
    console.log('Equipment types: 12')
    console.log('Rooms: 20')
    console.log('Bookings: 30')
  } finally {
    await prisma.$disconnect()
  }
}
