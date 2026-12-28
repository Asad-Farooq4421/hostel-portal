// Part 1: Rooms, fees and statistics
// Fills the database with sample data for the demo.
// Run with: npm run seed
// WARNING: it first deletes everything in the hostel_portal database.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Room = require('./models/Room');
const Application = require('./models/Application');
const Fee = require('./models/Fee');

// monthsAgo(0) is this month, monthsAgo(1) is last month. Result looks like "2026-12".
function monthsAgo(count) {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - count);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// A date in a past month, e.g. dayInMonth(3, 5) is the 5th, three months ago.
// Dates that would land in the future are moved back to now.
function dayInMonth(ago, day) {
  const date = new Date();
  date.setMonth(date.getMonth() - ago, day);
  return new Date(Math.min(date, Date.now()));
}

// 2 blocks x 3 floors x 4 rooms = 24 rooms. Example: A-203 is block A, floor 2, room 3.
function buildRooms() {
  const bedsPerRoom = [1, 2, 3, 4];
  const rentByBeds = { 1: 24000, 2: 16000, 3: 12000, 4: 9000 };
  const rooms = [];

  for (const block of ['A', 'B']) {
    for (const floor of [1, 2, 3]) {
      bedsPerRoom.forEach((beds, index) => {
        const hasAC = block === 'A' && floor === 3; // top floor of block A has AC
        rooms.push({
          roomNumber: `${block}-${floor}0${index + 1}`,
          block,
          floor,
          capacity: beds,
          monthlyRent: rentByBeds[beds] + (hasAC ? 4000 : 0),
          hasAC
        });
      });
    }
  }
  return rooms;
}

// [name, email, registration number, room, status]
const STUDENTS = [
  ['Asad Farooq', 'asad@hostel.pk', 'FA23-BCS-901', null, null], // has not applied yet
  ['Hamza Tariq', 'hamza@hostel.pk', 'FA23-BCS-902', 'A-102', 'Checked In'],
  ['Bilal Ahmed', 'bilal@hostel.pk', 'FA23-BCS-903', 'A-102', 'Checked In'],
  ['Usman Khalid', 'usman@hostel.pk', 'FA22-BSE-904', 'A-104', 'Checked In'],
  ['Saad Iqbal', 'saad@hostel.pk', 'FA24-BCS-905', 'A-104', 'Checked In'],
  ['Danish Raza', 'danish@hostel.pk', 'SP24-BAI-906', 'A-104', 'Checked In'],
  ['Haris Mehmood', 'haris@hostel.pk', 'FA23-BEE-907', 'A-201', 'Checked In'],
  ['Talha Yousaf', 'talha@hostel.pk', 'FA22-BCS-908', 'A-303', 'Checked In'],
  ['Zain Abbas', 'zain@hostel.pk', 'FA24-BSE-909', 'A-303', 'Approved'],
  ['Fahad Malik', 'fahad@hostel.pk', 'SP23-BCS-910', 'B-103', 'Checked In'],
  ['Omer Shafiq', 'omer@hostel.pk', 'FA23-BBA-911', 'B-103', 'Checked In'],
  ['Ali Hassan', 'ali@hostel.pk', 'FA24-BCS-912', 'B-202', 'Checked In'],
  ['Junaid Akram', 'junaid@hostel.pk', 'FA22-BEE-913', 'B-304', 'Checked In'],
  ['Hassan Nawaz', 'hassan@hostel.pk', 'FA24-BAI-914', 'B-202', 'Pending'],
  ['Moiz Siddiqui', 'moiz@hostel.pk', 'FA23-BSE-915', 'A-203', 'Pending'],
  ['Rehan Butt', 'rehan@hostel.pk', 'SP24-BCS-916', 'A-201', 'Pending'],
  ['Kashif Mirza', 'kashif@hostel.pk', 'FA21-BCS-917', 'B-101', 'Checked Out']
];

// The steps a student went through to reach each status
const STEPS = {
  'Pending': ['Pending'],
  'Approved': ['Pending', 'Approved'],
  'Checked In': ['Pending', 'Approved', 'Checked In'],
  'Checked Out': ['Pending', 'Approved', 'Checked In', 'Checked Out']
};

async function seed() {
  await connectDB();
  if (process.env.NODE_ENV === 'production') throw new Error('Seeding is for development only.');

  console.log('Clearing old data...');
  for (const model of [User, Room, Application, Fee]) await model.deleteMany({});
  // Make sure the unique indexes exist before adding data.
  await Promise.all([User, Room, Application, Fee].map((model) => model.syncIndexes()));

  await User.create({
    name: 'Imran Sheikh', email: 'warden@hostel.pk', password: 'Warden@123', role: 'warden'
  });
  await Room.insertMany(buildRooms());

  let feeCount = 0;
  for (const [name, email, registrationNo, roomNumber, status] of STUDENTS) {
    const student = await User.create({
      name, email, registrationNo, password: 'Student@123', phone: '0300-0000000'
    });
    if (!roomNumber) continue;

    const room = await Room.findOne({ roomNumber });

    // Residents moved in four months ago. New applications are from this month.
    const isNew = status === 'Pending' || status === 'Approved';
    const history = STEPS[status].map((step, index) => ({
      status: step,
      at: dayInMonth(isNew ? 0 : 4, 1 + index * 2)
    }));

    // insertMany skips the pre('save') hook, so we can set past dates ourselves.
    await Application.insertMany([
      {
        student: student._id,
        room: room._id,
        status,
        isActive: status !== 'Checked Out',
        history,
        createdAt: history[0].at
      }
    ]);

    // Approved and Checked In students hold a bed.
    if (status === 'Approved' || status === 'Checked In') {
      await Room.updateOne({ _id: room._id }, { $inc: { occupied: 1 } });
    }

    if (status !== 'Checked In') continue;

    // Four months of fees. Older months are paid, some recent ones are not.
    for (const ago of [3, 2, 1, 0]) {
      const paid = ago >= 2 || (ago === 1 && feeCount % 5 !== 0) || (ago === 0 && feeCount % 3 === 1);
      await Fee.create({
        student: student._id,
        room: room._id,
        month: monthsAgo(ago),
        amount: room.monthlyRent,
        status: paid ? 'Paid' : 'Unpaid',
        paidAt: paid ? dayInMonth(ago, 5) : null
      });
      feeCount += 1;
    }
  }

  console.log(`Added 1 warden, ${STUDENTS.length} students, 24 rooms and ${feeCount} fees.`);
  console.log('');
  console.log('Warden login:   warden@hostel.pk / Warden@123');
  console.log('Student login:  asad@hostel.pk   / Student@123  (can apply for a room)');
  console.log('Student login:  hamza@hostel.pk  / Student@123  (living in A-102, has fees)');
}

seed()
  .catch((error) => {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
